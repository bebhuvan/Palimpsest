import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  formatYearSpan,
  LanguageCorePayloadSchema,
  type LanguagePoint,
  LanguagePointsSchema,
  toPassSlug,
} from "@palimpsest/schema";
import {
  type CliopatriaPolitySeed,
  fetchWikipediaTitlesIntoVault,
  type ParsedWikipediaArticle,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { extractCoordsStrata, loadCliopatriaStratigraphy } from "./ground-and-d1.ts";
import {
  type BatchPassOptions,
  collectArticleSectionSlices,
  createModelSelector,
  createTelemetryState,
  finishPassBatch,
  generateAndRepairPassRecord,
  resolveLanguageWikiArticle,
  runBoundedConcurrency,
  selectBalancedBatch,
} from "./llm-batch.ts";

export const LANGUAGE_PASS_ID = "language.core";
export const LANGUAGE_PROMPT_VERSION = "language-v1.0";
const DEFAULT_LANGUAGE_MODEL = "opencode-go/hy4-flash-free";

interface LanguageWorkItem {
  lang: LanguagePoint;
  slug: string;
  strata: string[];
  wp?: ParsedWikipediaArticle | undefined;
  wpCiteId?: string | undefined;
  allowedSourceIds: Set<string>;
  evidenceSha256: string;
}

const LANGUAGE_SYSTEM_PROMPT = `You write concise, vivid, surprising stories about human languages and linguistic homelands for Palimpsest.

MISSION:
Using ONLY the supplied Glottolog classification, mapped historical sovereignty layers, and linguistic encyclopedia excerpts, write a lively micro-portrait for curious non-specialists:
- "blurb": 40-235 chars. Tell the reader what makes this tongue or language family unforgettable—scripts carried across oceans or caravans, tonal whistling, dying court registers, loanwords, trade creoles, or survival across empires.
- "detail": OPTIONAL 30-255 chars. One concrete grammatical quirk, writing system, earliest inscription, trade link, or survival story attested in the supplied notes. OMIT if only coordinates and family name are attested.

RULES:
- Never invent speaker counts, grammatical features, scripts, or origins not stated in the supplied notes.
- Explain any linguistic idea in plain everyday English—no dry academic jargon, no AI clichés ("tapestry", "testament", "vibrant", "complex web"), no meta-prompt words ("evidence packet", "supplied notes").
- End every sentence cleanly on words and punctuation.
- Every ID in "citations" MUST appear verbatim in "Allowed citation IDs".
- Return ONLY raw JSON matching {"blurb": "...", "detail": "...", "citations": [...]}.`;

function loadPeoplesJson(rootDir: string): LanguagePoint[] {
  const path = join(rootDir, "data/api/v1/peoples.json");
  if (!existsSync(path)) {
    throw new Error(`Missing ${path}. Run "npm run seed" first.`);
  }
  return LanguagePointsSchema.parse(JSON.parse(readFileSync(path, "utf8")));
}

const LANDMARK_LANGUAGE_RE =
  /^(?:cusco\s+)?(?:quechua|nahuatl|arabic|mandarin|swahili|tamil|sanskrit|persian|turkish|japanese|korean|hindi|bengali|yoruba|amharic|latin|greek|hebrew|malay|javanese|khmer|tibetan|mongolian|guarani|maya|navajo|basque|ainu|sumerian|akkadian|aramaic|coptic)/i;

function scoreLanguagePriority(lang: LanguagePoint): number {
  const homeland = lang.isFamilyHomeland ? 50 : 0;
  const landmark = LANDMARK_LANGUAGE_RE.test(lang.name) ? 45 : 0;
  const from = lang.activeFrom ?? 1500;
  const to = lang.activeTo ?? 2024;
  const ageBonus = from < 0 ? 30 : from < 1200 ? 18 : 6;
  const extinctBonus = to < 1950 ? 10 : 0;
  return homeland + landmark + ageBonus + extinctBonus;
}

async function harvestMissingLanguageWikis(
  vault: Vault,
  batch: readonly LanguagePoint[],
): Promise<void> {
  const missing: string[] = [];
  for (const lang of batch) {
    const already = await resolveLanguageWikiArticle(vault, lang);
    if (already) continue;
    const primaryTitle = lang.isFamilyHomeland
      ? `${lang.family} languages`
      : `${lang.name} language`;
    const hit = await vault.get("wikipedia", `en:${primaryTitle}`);
    if (hit.status !== "hit") missing.push(primaryTitle);
  }
  const uniqueMissing = [...new Set(missing)].slice(0, 300);
  if (uniqueMissing.length === 0) return;
  const res = await fetchWikipediaTitlesIntoVault(vault, uniqueMissing, "en");
  console.log(
    `Language Wikipedia harvest: pinned=${res.pinned}, skipped=${res.skipped}, misses=${res.failed.length} (capped at 300/run)`,
  );
}

function formatLanguagePrompt(item: LanguageWorkItem): string {
  const { lang, strata, wp, allowedSourceIds } = item;
  const span =
    lang.activeFrom !== undefined && lang.activeTo !== undefined
      ? formatYearSpan(lang.activeFrom, lang.activeTo)
      : "Historical span";
  const wikiLines = wp
    ? [
        `Wikipedia article: ${wp.title}`,
        ...(wp.leadSummary ? [`Summary: ${wp.leadSummary}`] : []),
        ...wp.leadParagraphs.slice(0, 2).map((p) => p.text),
        ...collectArticleSectionSlices(wp, 3600).map((s) => `${s.heading}: ${s.body}`),
      ]
    : [
        "Wikipedia excerpt: unavailable (rely strictly on Glottolog classification and regional states below).",
      ];
  return [
    `LANGUAGE RECORD (tier=${wp ? "MEDIUM" : "SPARSE"} — omit detail if no concrete quirk is attested):`,
    `Name: ${lang.name}${lang.isFamilyHomeland ? " (Language family homeland anchor)" : ""}`,
    `Glottolog ID: ${lang.id} · Family: ${lang.family} · Macroarea: ${lang.macroarea}`,
    `Mapped window: ${span} · Coordinates: (${lang.coords[0].toFixed(2)}, ${lang.coords[1].toFixed(2)})`,
    ...(strata.length ? [`States at these coordinates: ${strata.join("; ")}`] : []),
    `Allowed citation IDs (EXACT strings): ${[...allowedSourceIds].join(", ")}`,
    "",
    ...wikiLines,
  ].join("\n");
}

async function prepareLanguageItem(
  lang: LanguagePoint,
  vault: Vault,
  cells: ReadonlyMap<number, number[]>,
  politiesById: ReadonlyMap<number, CliopatriaPolitySeed>,
): Promise<LanguageWorkItem> {
  const slug = toPassSlug(lang.id);
  const strata = extractCoordsStrata(lang.coords, cells, politiesById, 10);
  const wp = await resolveLanguageWikiArticle(vault, lang);
  const wpCiteId = wp ? `wp-lang-${slug}` : undefined;
  const allowedSourceIds = new Set<string>([
    "glottolog",
    ...(strata.length ? ["cliopatria"] : []),
    ...(wpCiteId ? [wpCiteId] : []),
  ]);
  const evidenceSha256 = createHash("sha256")
    .update(
      JSON.stringify({
        v: LANGUAGE_PROMPT_VERSION,
        id: lang.id,
        family: lang.family,
        strata,
        wpTitle: wp?.title ?? null,
      }),
    )
    .digest("hex");
  return { lang, slug, strata, wp, wpCiteId, allowedSourceIds, evidenceSha256 };
}

async function collectLanguageQueue(
  rootDir: string,
  vault: Vault,
  batch: readonly LanguagePoint[],
  force: boolean,
): Promise<{ queue: LanguageWorkItem[]; skipped: number }> {
  const strat = loadCliopatriaStratigraphy(join(rootDir, "data/raw/cliopatria-v0.2.0.zip"));
  const politiesById = new Map(strat.polities.map((p) => [p.id, p]));
  const queue: LanguageWorkItem[] = [];
  let skipped = 0;
  for (const lang of batch) {
    const item = await prepareLanguageItem(lang, vault, strat.cells, politiesById);
    const existing = await vault.getEnrichmentPass("language", item.slug, LANGUAGE_PASS_ID);
    const fresh =
      !force &&
      existing?.evidenceSha256 === item.evidenceSha256 &&
      existing.promptVersion === LANGUAGE_PROMPT_VERSION;
    if (fresh) skipped += 1;
    else queue.push(item);
  }
  return { queue, skipped };
}

/** Synthesize cultural & linguistic micro-stories (`language.core`) over Glottolog + Vault articles. */
export async function runSynthesizeLanguages(opts: BatchPassOptions = {}) {
  const rootDir = opts.rootDir ?? process.cwd();
  const models = createModelSelector(opts, DEFAULT_LANGUAGE_MODEL);
  const reasoningEffort = opts.reasoningEffort ?? "low";
  const concurrency = Math.max(1, Math.min(6, opts.concurrency ?? 3));
  const maxUsd = opts.maxUsd ?? 0.5;
  const languages = loadPeoplesJson(rootDir);
  const vault = new Vault(join(rootDir, "data/vault"));

  try {
    const candidates =
      opts.limit !== undefined && !opts.force && !opts.slugs
        ? (() => {
            const pinned = vault.getPinnedSlugsForPass(
              "language",
              LANGUAGE_PASS_ID,
              LANGUAGE_PROMPT_VERSION,
            );
            return languages.filter((l) => !pinned.has(toPassSlug(l.id)));
          })()
        : languages;
    const batch = selectBalancedBatch(candidates, opts, {
      getSlug: (l) => toPassSlug(l.id),
      score: scoreLanguagePriority,
      getBucket: (l) => l.macroarea,
      label: "language",
    });
    if (!opts.dryRun) await harvestMissingLanguageWikis(vault, batch);
    const { queue, skipped } = await collectLanguageQueue(
      rootDir,
      vault,
      batch,
      Boolean(opts.force),
    );

    if (opts.dryRun || queue.length === 0) {
      console.log(
        `Pass "${LANGUAGE_PASS_ID}"${opts.dryRun ? " (dry-run)" : ""}: pending=${queue.length}, skipped=${skipped}, model=${models.summary}`,
      );
      return { synthesized: 0, skipped, failed: [], estimatedUsd: 0 };
    }

    const state = createTelemetryState();
    console.log(
      `Pass "${LANGUAGE_PASS_ID}" [${LANGUAGE_PROMPT_VERSION}] -> ${models.summary}: running ${queue.length} (skipped=${skipped}), concurrency=${concurrency}`,
    );
    await runBoundedConcurrency(
      queue,
      concurrency,
      maxUsd,
      state,
      async (item) => {
        const picked = models.pick();
        const record = await generateAndRepairPassRecord({
          slug: item.slug,
          targetKind: "language",
          passId: LANGUAGE_PASS_ID,
          domain: "society",
          promptVersion: LANGUAGE_PROMPT_VERSION,
          evidenceSha256: item.evidenceSha256,
          evidenceTier: item.wp ? "medium" : "sparse",
          allowedSourceIds: item.allowedSourceIds,
          payloadSchema: LanguageCorePayloadSchema,
          systemPrompt: LANGUAGE_SYSTEM_PROMPT,
          userPrompt: formatLanguagePrompt(item),
          repairHint:
            "Return valid JSON matching {blurb (35-240 chars), optional detail (25-260 chars), citations (exact IDs from Allowed citation IDs)} with zero AI clichés or meta-prompt words.",
          ...picked,
          reasoningEffort,
          maxTokens: 1100,
          temperature: 0.45,
          state,
        });
        await vault.putEnrichmentPass(record);
      },
      (item) => item.slug,
      models.isOpencodePool,
    );

    return finishPassBatch(LANGUAGE_PASS_ID, skipped, state);
  } finally {
    vault.close();
  }
}

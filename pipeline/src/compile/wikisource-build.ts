import {
  pinCultureCatalog,
  readWikisourceWorks,
  WIKISOURCE_WORK_LANGS,
  type WikisourceWorkRow,
} from "../sources/index.ts";
import type { Vault } from "../vault/index.ts";
import { compileWikisourceWorks, type WikisourceRejection } from "./wikisource-catalogue.ts";

/** Vault key of the compiled Wikisource works catalogue, read by the culture build. */
const WIKISOURCE_WORKS_PIN = {
  source: "wikisource",
  key: "culture:wikisource-works-catalog",
} as const;

export interface WikisourceBuildReport {
  generatedAt: string;
  languages: Array<{ lang: string; retrieved: string; rows: number }>;
  missingLanguages: string[];
  rejected: Partial<Record<WikisourceRejection, number>>;
  works: number;
  byRegion: Record<string, number>;
  byMedium: Record<string, number>;
}

/**
 * Doing: reads every harvested Wikisource, compiles one Culture work per Wikidata work, and pins
 * the catalogue in the vault where the culture build picks it up.
 */
export async function runWikisourceWorksBuild(
  rawRoot: string,
  vault: Vault,
): Promise<WikisourceBuildReport> {
  const rows: WikisourceWorkRow[] = [];
  const report: WikisourceBuildReport = {
    generatedAt: new Date().toISOString(),
    languages: [],
    missingLanguages: [],
    rejected: {},
    works: 0,
    byRegion: {},
    byMedium: {},
  };
  for (const lang of WIKISOURCE_WORK_LANGS) {
    const harvested = readWikisourceWorks(rawRoot, lang);
    if (harvested === undefined) {
      report.missingLanguages.push(lang);
      continue;
    }
    report.languages.push({ lang, retrieved: harvested.retrieved, rows: harvested.rows.length });
    for (const row of harvested.rows) rows.push(row);
  }
  if (report.missingLanguages.length > 0) {
    // Pinning a partial set would drop every work of the missing languages from the next build.
    throw new Error(
      `Wikisource works not harvested for: ${report.missingLanguages.join(", ")}. Run npm run harvest:wikisource-works first.`,
    );
  }
  const { works, rejected } = compileWikisourceWorks(rows);
  const pinned = await pinCultureCatalog(
    vault,
    WIKISOURCE_WORKS_PIN.source,
    WIKISOURCE_WORKS_PIN.key,
    works,
    "CC-BY-SA-4.0",
  );
  report.rejected = rejected;
  report.works = pinned.length;
  for (const w of pinned) {
    report.byRegion[w.region] = (report.byRegion[w.region] ?? 0) + 1;
    report.byMedium[w.medium] = (report.byMedium[w.medium] ?? 0) + 1;
  }
  return report;
}

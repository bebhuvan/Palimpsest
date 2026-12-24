import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { z } from "zod";

const LedgerSchema = z.record(
  z.string(),
  z.object({ sha256: z.string(), changed: z.string().optional() }),
);

/**
 * The day each page's record last changed, for the sitemap. Search engines ignore `lastmod` unless
 * it is true, so a page seen for the first time by a new ledger has no date, and gets one only when
 * a later build finds its record different. The ledger lives in `data/research/page-dates.json`.
 */
export function datePages(
  ledgerPath: string,
  apiDir: string,
  pages: readonly { path: string; record: string }[],
  today: string,
): Map<string, string> {
  const known = existsSync(ledgerPath);
  const before = known ? LedgerSchema.parse(JSON.parse(readFileSync(ledgerPath, "utf8"))) : {};
  const after: z.infer<typeof LedgerSchema> = {};
  const dates = new Map<string, string>();
  for (const { path, record } of pages) {
    const sha256 = createHash("sha256")
      .update(readFileSync(join(apiDir, record)))
      .digest("hex");
    const last = before[path];
    const changed = last?.sha256 === sha256 ? last.changed : known ? today : undefined;
    after[path] = { sha256, ...(changed ? { changed } : {}) };
    if (changed) dates.set(path, changed);
  }
  mkdirSync(dirname(ledgerPath), { recursive: true });
  writeFileSync(ledgerPath, `${JSON.stringify(after, null, 1)}\n`, "utf8");
  return dates;
}

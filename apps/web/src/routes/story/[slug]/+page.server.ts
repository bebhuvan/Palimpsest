import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { EntryGenerator } from "./$types";

export const entries: EntryGenerator = () => {
  const p = resolve("static/api/v1/stories-index.json");
  if (!existsSync(p)) return [];
  const data = JSON.parse(readFileSync(p, "utf8")) as { stories?: Array<{ slug: string }> };
  return (data.stories ?? []).map((s) => ({ slug: s.slug }));
};

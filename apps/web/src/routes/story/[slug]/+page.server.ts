import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ShortHistorySchema } from "@palimpsest/schema";
import { error } from "@sveltejs/kit";
import { shortSheets } from "#lib/server/page-notes.ts";
import type { EntryGenerator, PageServerLoad } from "./$types";

const readJson = (path: string): unknown => {
  const p = resolve("static/api/v1", path);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
};

export const entries: EntryGenerator = () => {
  const data = readJson("stories-index.json") as { stories?: Array<{ slug: string }> } | null;
  return (data?.stories ?? []).map((s) => ({ slug: s.slug }));
};

/** The real titles of the pages a story links to, so its doors do not read as addresses. */
export const load: PageServerLoad = ({ params }) => {
  const raw = readJson(`stories/${params.slug}.json`);
  const sheets = shortSheets()[params.slug];
  if (!raw || !sheets) error(404, `No short history called "${params.slug}"`);
  const titles: Record<string, string> = {};
  const { dossiers, entities, polities } = ShortHistorySchema.parse(raw).rabbitHoles;
  const pages = { dossiers, entities, polities };
  for (const [dir, slugs] of Object.entries(pages)) {
    for (const slug of slugs) {
      const page = readJson(`${dir}/${slug}.json`) as { title?: string; name?: string } | null;
      const title = page?.title ?? page?.name;
      if (title) titles[slug] = title;
    }
  }
  return { titles, sheets };
};

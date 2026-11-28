import {
  type LiteratureArchivesShard,
  LiteratureArchivesShardSchema,
  type LiteratureWork,
  type WorldRegion,
  type Year,
} from "@palimpsest/schema";
import { dataUrl } from "./api.ts";

let cachedShard: LiteratureArchivesShard | null = null;
let inflight: Promise<LiteratureArchivesShard> | null = null;

/** Lazy-fetch `/api/v1/archives/literature.json` once and cache in browser memory. */
export async function loadLiteratureArchives(): Promise<LiteratureArchivesShard> {
  if (cachedShard) return cachedShard;
  if (!inflight) {
    inflight = fetch(dataUrl("/api/v1/archives/literature.json"))
      .then(async (res) => {
        if (!res.ok) throw new Error(`literature.json ${res.status}`);
        const parsed = LiteratureArchivesShardSchema.parse(await res.json());
        cachedShard = parsed;
        return parsed;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Filter literature works linked directly by slug or overlapping region/year span. */
export function selectRelevantLiterature(
  works: readonly LiteratureWork[],
  opts: {
    dossierSlug?: string | undefined;
    politySlug?: string | undefined;
    region: WorldRegion;
    from: Year;
    to: Year;
    limit?: number | undefined;
  },
): LiteratureWork[] {
  const direct = works.filter(
    (w) =>
      (opts.dossierSlug && w.dossierSlugs?.includes(opts.dossierSlug)) ||
      (opts.politySlug && w.politySlugs?.includes(opts.politySlug)),
  );
  const directIds = new Set(direct.map((w) => w.id));
  const nearby = works.filter(
    (w) =>
      !directIds.has(w.id) &&
      w.region === opts.region &&
      w.year >= opts.from - 100 &&
      w.year <= opts.to + 100,
  );
  return [...direct, ...nearby].slice(0, opts.limit ?? 8);
}

export const LITERATURE_REPO_LABELS: Record<LiteratureWork["repository"], string> = {
  gutenberg: "Project Gutenberg",
  "standard-ebooks": "Standard Ebooks",
  "internet-archive": "Internet Archive",
  wikisource: "Wikisource",
  "paper-lanterns": "Paper Lanterns",
  akshara: "Project Akshara",
};

import {
  type ThematicInsightShard,
  ThematicInsightShardSchema,
  type ThematicInsightTheme,
} from "@palimpsest/schema";
import { dataUrl } from "./api.ts";

const cache = new Map<ThematicInsightTheme, ThematicInsightShard>();
const inflight = new Map<ThematicInsightTheme, Promise<ThematicInsightShard>>();

/** Lazy-fetch `/api/v1/insights/<theme>.json` once per theme and cache in browser memory. */
export async function loadThematicInsightShard(
  theme: ThematicInsightTheme,
): Promise<ThematicInsightShard> {
  const hit = cache.get(theme);
  if (hit) return hit;
  let pending = inflight.get(theme);
  if (!pending) {
    pending = fetch(dataUrl(`/api/v1/insights/${theme}.json`))
      .then(async (res) => {
        if (!res.ok) throw new Error(`insights/${theme}.json ${res.status}`);
        const parsed = ThematicInsightShardSchema.parse(await res.json());
        cache.set(theme, parsed);
        return parsed;
      })
      .finally(() => {
        inflight.delete(theme);
      });
    inflight.set(theme, pending);
  }
  return pending;
}

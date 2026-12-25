import { loadStats } from "#lib/server/stats.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = loadStats;

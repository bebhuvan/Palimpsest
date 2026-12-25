import { listStories } from "#lib/server/stories-list.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = () => ({ stories: listStories() });

import { listRealms } from "#lib/server/realms-list.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = () => ({ parts: listRealms() });

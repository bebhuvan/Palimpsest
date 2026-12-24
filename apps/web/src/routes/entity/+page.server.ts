import { listRecords } from "#lib/server/world.ts";
import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = () => ({ records: listRecords() });

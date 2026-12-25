import { loadPolitySlugEntries } from "#lib/server/entries.ts";
import type { EntryGenerator } from "./$types";

// No load here: a server load would publish a second file for each of some 1,500 realms.
export const entries: EntryGenerator = () => loadPolitySlugEntries();

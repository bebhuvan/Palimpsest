import { PolitiesIndexSchema } from "@palimpsest/schema";
import type { PageServerLoad } from "./$types";

/** Every realm with its own page, as [slug, name] pairs under the letter it files at. */
export const load: PageServerLoad = async ({ fetch }) => {
  const res = await fetch("/api/v1/polities-index.json");
  if (!res.ok) throw new Error(`Failed to load polities-index.json (${res.status})`);
  const realms = PolitiesIndexSchema.parse(await res.json())
    .flatMap((p): [slug: string, name: string][] => (p.slug ? [[p.slug, p.name]] : []))
    .sort((a, b) => a[1].localeCompare(b[1], "en"));
  const letters = new Map<string, [slug: string, name: string][]>();
  for (const realm of realms) {
    const first = realm[1]
      .normalize("NFD")
      .replace(/[^\p{L}\p{N}]/gu, "")
      .charAt(0)
      .toUpperCase();
    const letter = /[A-Z]/.test(first) ? first : "#";
    const group = letters.get(letter);
    if (group) group.push(realm);
    else letters.set(letter, [realm]);
  }
  return { letters: [...letters].map(([letter, group]) => ({ letter, realms: group })) };
};

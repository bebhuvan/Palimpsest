import { DossierSchema } from "@palimpsest/schema";
import { error } from "@sveltejs/kit";
import { coverLand } from "#lib/server/cover.ts";
import { loadManifestSlugEntries } from "#lib/server/entries.ts";
import { temperOf } from "#lib/tempers.ts";
import type { EntryGenerator, RequestHandler } from "./$types";

export const prerender = true;

export const entries: EntryGenerator = () =>
  loadManifestSlugEntries("dossierSlugs").flatMap(({ slug }) => [
    { slug, frame: "wide" },
    { slug, frame: "tall" },
  ]);

/** The land under one story's cover, drawn once at build time. */
export const GET: RequestHandler = async ({ params, fetch }) => {
  const { frame } = params;
  if (frame !== "wide" && frame !== "tall") error(404, `No such sheet "${frame}"`);
  const res = await fetch(`/api/v1/dossiers/${params.slug}.json`);
  if (!res.ok) error(404, `Unknown dossier "${params.slug}"`);
  const dossier = DossierSchema.parse(await res.json());
  const night = temperOf(dossier.slug, dossier.connections) === "night";
  return new Response(coverLand(dossier, frame, night ? "#2b3036" : "#fff"), {
    headers: { "content-type": "image/svg+xml" },
  });
};

// /dossier/<slug>/<year> (SP4 pilot): the place's narrative dossier rendered
// beside the current §5.1 sidebar, both from the same checksum-verified
// briefing artifact. Client-side only, like /place; an unpublished place (or
// a briefing with no adopted dossier) is an honest absence, not an error.
import type { PageLoad } from "./$types";

export const prerender = false;
export const ssr = false;

export const load: PageLoad = ({ params }) => {
  return { slug: params.slug, year: params.year };
};

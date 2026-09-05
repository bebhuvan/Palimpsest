// /place/<slug>/<year> (ship pass): one compiled place briefing from the
// published release, served through the SPA fallback shell and rendered
// client-side only. The bytes are checksum-verified before anything renders
// (I6); an unpublished place+year is an honest absence, not an error.
import type { PageLoad } from "./$types";

export const prerender = false;
export const ssr = false;

export const load: PageLoad = ({ params }) => {
  return { slug: params.slug, year: params.year };
};

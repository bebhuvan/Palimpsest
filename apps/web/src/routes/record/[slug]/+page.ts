// /record/<slug> (P1 ⑭): one entity record from the published release, served
// through the SPA fallback shell and rendered client-side only. The bytes are
// checksum-verified before anything renders (I6); an unpublished slug is an
// honest absence, not an error.
import type { PageLoad } from "./$types";

export const prerender = false;
export const ssr = false;

export const load: PageLoad = ({ params }) => {
  return { slug: params.slug };
};

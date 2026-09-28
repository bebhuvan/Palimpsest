import type { Handle } from "@sveltejs/kit";

/**
 * Svelte's server output marks blocks with comments (<!--[-->, <!--]-->, <!--[0-->…) so a
 * client can hydrate them. These pages ship no JavaScript (csr = false), so the markers are
 * dead weight: a sixth of 1543's HTML, enough to push it past the 150 KB page budget (I9).
 */
const HYDRATION_MARKER = /<!--(?:\[!?-?\d*|\]|[a-z0-9]*)-->/g;

export const handle: Handle = ({ event, resolve }) =>
  resolve(event, { transformPageChunk: ({ html }) => html.replace(HYDRATION_MARKER, "") });

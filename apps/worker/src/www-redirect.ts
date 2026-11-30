const CANONICAL_ORIGIN = "https://palimpsest.world";

/**
 * Deployed separately (wrangler.www.jsonc) on www.palimpsest.world: permanently redirects every
 * request to the same path and query on the bare domain, so there is one canonical address and
 * search engines never index a duplicate copy.
 */
export default {
  fetch(request: Request): Response {
    const url = new URL(request.url);
    return Response.redirect(`${CANONICAL_ORIGIN}${url.pathname}${url.search}`, 301);
  },
} satisfies ExportedHandler;

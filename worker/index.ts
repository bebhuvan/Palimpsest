// Palimpsest Worker: serves the static app shell via Cloudflare assets; /data/* is read
// from the R2 DATA bucket (immutable cache keys). Fail-closed on missing objects (I6).

interface Env {
  DATA: R2Bucket;
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/data/")) {
      let key: string;
      try {
        key = decodeURIComponent(url.pathname.slice("/data/".length));
      } catch {
        return new Response(JSON.stringify({ error: "bad key" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      if (key === "" || key.includes("..")) {
        return new Response(JSON.stringify({ error: "bad key" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const object = await env.DATA.get(key);
      if (object === null) {
        return new Response(JSON.stringify({ error: "not found", key }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      }
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set("etag", object.httpEtag);
      // Build objects are immutable (content-addressed); the latest.json pointer
      // is the only mutable key and must revalidate (I6 fail-closed chain).
      headers.set(
        "cache-control",
        key.startsWith("builds/") ? "public, max-age=31536000, immutable" : "no-cache",
      );
      return new Response(object.body, { headers });
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

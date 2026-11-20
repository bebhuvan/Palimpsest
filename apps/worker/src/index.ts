import { RuntimeCapabilitiesSchema } from "@atlas/schema";
import { handleGroundRequest } from "./ground.ts";
import { CORS_HEADERS, errorResponse, jsonResponse } from "./http.ts";
import { handleSearchRequest } from "./search.ts";
import { handleTileRequest } from "./tiles.ts";

async function runApiRoute(
  event: "search_error" | "ground_error" | "tile_error",
  handler: () => Promise<Response>,
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(JSON.stringify({ event, message }));
    return errorResponse(500, "Internal worker error");
  }
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    if (
      request.method === "OPTIONS" &&
      (url.pathname.startsWith("/api/v1/") || url.pathname.startsWith("/tiles/"))
    ) {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname.startsWith("/tiles/")) {
      return runApiRoute("tile_error", () => handleTileRequest(request, env.ASSETS));
    }

    if (url.pathname === "/api/v1/runtime.json") {
      try {
        const row = await env.ATLAS_DB.prepare(
          "SELECT (SELECT COUNT(*) FROM search_docs) AS docs, (SELECT COUNT(*) FROM ground_cells) AS cells",
        ).first<{ docs: number; cells: number }>();
        if (row && Number(row.docs) > 0 && Number(row.cells) > 0) {
          return jsonResponse(
            RuntimeCapabilitiesSchema.parse({
              schemaVersion: 1,
              mode: "worker-d1",
              d1Search: true,
              d1Ground: true,
              indexedDocs: Number(row.docs),
              groundCells: Number(row.cells),
            }),
          );
        }
      } catch {
        // Unseeded or unmigrated D1 seamlessly serves static runtime.json
      }
      return env.ASSETS.fetch(request);
    }

    if (url.pathname === "/api/v1/search") {
      return runApiRoute("search_error", () => handleSearchRequest(url, env.ATLAS_DB));
    }

    if (url.pathname === "/api/v1/ground") {
      return runApiRoute("ground_error", () => handleGroundRequest(url, env.ATLAS_DB));
    }

    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;

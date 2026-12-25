import { json } from "@sveltejs/kit";
import { atlasSide } from "#lib/server/atlas-side.ts";

export const prerender = true;

export const GET = () => json(atlasSide());

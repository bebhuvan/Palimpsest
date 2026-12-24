import type { Coords } from "@palimpsest/schema";
import coastUrl from "#lib/assets/coast.json?url";

export type Coast = { type: "MultiPolygon"; coordinates: Coords[][][] };
let coastPromise: Promise<Coast | null> | null = null;

/** The committed coastline, fetched once per visit; a failure is logged and the sea stays empty. */
export function loadCoast(): Promise<Coast | null> {
  coastPromise ??= fetch(coastUrl)
    .then((res) =>
      res.ok ? (res.json() as Promise<Coast>) : Promise.reject(new Error(`coast ${res.status}`)),
    )
    .catch((err: unknown) => {
      console.error("Coastline unavailable", err);
      coastPromise = null;
      return null;
    });
  return coastPromise;
}

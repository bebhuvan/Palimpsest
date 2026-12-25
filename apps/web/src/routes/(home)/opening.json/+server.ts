import { json } from "@sveltejs/kit";
import type { OpeningExtras } from "#lib/home.ts";
import { openingMaps } from "#lib/server/page-notes.ts";
import { listRecords } from "#lib/server/world.ts";

export const prerender = true;

/** What the home page asks for once it stands: the realm each story lay in, and who was alive when. */
export const GET = () => {
  const lives = listRecords().flatMap((r) =>
    r.kind === "person" && r.life && r.picture
      ? [
          {
            slug: r.slug,
            name: r.name,
            about: r.subtitle,
            picture: r.picture,
            region: r.region,
            from: r.from,
            to: r.to,
          },
        ]
      : [],
  );
  return json({ realms: openingMaps().realms, lives } satisfies OpeningExtras);
};

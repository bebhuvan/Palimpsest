import type { Dossier } from "@palimpsest/schema";
import { expect, it } from "vitest";
import { tagGlobalArcsWithSlug } from "../src/compile/catalogs/dossiers/seed-dossiers-extra.ts";

it("keeps comparisons off the map, where every arc is drawn as a route", () => {
  const dossier = {
    slug: "nan-madol",
    connections: [{ id: "arc-p6-nanmadol-hangzhou" }, { id: "arc-baghdad-cordoba" }],
  } as unknown as Dossier;
  expect(tagGlobalArcsWithSlug([dossier]).map((a) => a.id)).toEqual(["arc-baghdad-cordoba"]);
});

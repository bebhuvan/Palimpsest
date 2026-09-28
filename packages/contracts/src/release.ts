import { z } from "zod";
import { DossierUnitSchema } from "./dossier";
import { Sha256Schema, SourcePinSchema } from "./provenance";
import { EraSchema, LensSchema, RegionSchema } from "./taxonomy";

/** A published object: immutable, content-addressed, verified before the pointer moves. */
const ArtifactRefSchema = z.object({
  path: z.string().regex(/^[a-z0-9][a-z0-9/._-]*$/, "relative object path"),
  sha256: Sha256Schema,
  bytes: z.number().int().positive(),
});

const TilesetSchema = z.object({
  id: z.string().min(1),
  artifact: ArtifactRefSchema,
  minZoom: z.number().int().min(0).max(22),
  maxZoom: z.number().int().min(0).max(22),
  layers: z.array(z.string().min(1)).min(1),
  sources: z.array(SourcePinSchema).min(1),
});

/** The fairness grid as published on the scoreboard (I15): features per region × era. */
const FairnessCellSchema = z.object({
  region: RegionSchema,
  era: EraSchema,
  count: z.number().int().nonnegative(),
  floor: z.number().int().nonnegative(),
  sourcePoor: z.boolean(),
});

export const ReleaseManifestSchema = z.object({
  build: z.string().regex(/^b-\d{8}T\d{6}Z-[0-9a-f]{8}$/, "build id"),
  created: z.iso.datetime(),
  dossiers: z.array(z.object({ unit: DossierUnitSchema, artifact: ArtifactRefSchema })),
  records: z.array(z.object({ id: z.string().min(1), artifact: ArtifactRefSchema })),
  layers: z.array(z.object({ lens: LensSchema, artifact: ArtifactRefSchema })),
  tilesets: z.array(TilesetSchema),
  fairness: z.array(FairnessCellSchema),
});
export type ReleaseManifest = z.infer<typeof ReleaseManifestSchema>;

/** `latest.json`: written last, only after the manifest it names has verified. */
export const ReleasePointerSchema = z.object({
  build: ReleaseManifestSchema.shape.build,
  manifest: ArtifactRefSchema,
});

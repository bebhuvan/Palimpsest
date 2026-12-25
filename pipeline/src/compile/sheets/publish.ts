import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import type { MapSheet } from "@palimpsest/schema";
import sharp from "sharp";
import type { Drawing, Land } from "./draw.ts";
import type { SheetJob } from "./draw-worker.ts";
import { loadTextures } from "./textures.ts";

/** Raise this when the drawing itself changes, so that every sheet is drawn again. */
const DRAWING = 1;
/** Maps of the whole world were drawn again once borders stopped running back across them. */
const WORLD_DRAWING = 2;

/** A drawing and the pictures wanted of it, named by what they show. */
export interface Job {
  drawing: Drawing;
  files: { name: string; width: number }[];
}

export function jobFor(drawing: Drawing, widths: readonly number[]): Job {
  const id = createHash("sha256")
    .update(JSON.stringify([drawing.view.world ? WORLD_DRAWING : DRAWING, drawing]))
    .digest("hex")
    .slice(0, 16);
  return { drawing, files: widths.map((width) => ({ name: `${id}-${width}.avif`, width })) };
}

export const publishedAs = ({ files }: Job): MapSheet["files"] =>
  files.map(({ name, width }) => ({ src: `/sheets/${name}`, width }));

/** Borders to a tenth of a degree, finer than any sheet can show. */
export const thin = (land: Land): Land => {
  const round = (ring: Land[number][number]) => {
    const out: [number, number][] = [];
    for (const [lon, lat] of ring) {
      const at: [number, number] = [Math.round(lon * 10) / 10, Math.round(lat * 10) / 10];
      const last = out.at(-1);
      if (last?.[0] !== at[0] || last[1] !== at[1]) out.push(at);
    }
    return out;
  };
  return land.map((p) => p.map(round).filter((r) => r.length > 3)).filter((p) => p.length > 0);
};

/** A small grey picture under each name, where a build has no map data to draw from. */
export async function layStandIns(dir: string, names: readonly string[]): Promise<void> {
  mkdirSync(dir, { recursive: true });
  const plain = sharp({ create: { width: 16, height: 16, channels: 3, background: "#ddd" } });
  const as = {
    avif: await plain.clone().avif().toBuffer(),
    webp: await plain.clone().webp().toBuffer(),
  };
  for (const name of names)
    writeFileSync(join(dir, name), name.endsWith(".webp") ? as.webp : as.avif);
}

/** Draws on every core but one, each thread taking the next sheet as it finishes the last. */
async function drawAll(jobs: readonly SheetJob[], rawDir: string, cacheDir: string) {
  if (jobs.length === 0) return;
  const textures = await loadTextures(rawDir, cacheDir);
  const waiting = [...jobs];
  const threads = Math.min(jobs.length, Math.max(1, availableParallelism() - 1), 12);
  await Promise.all(
    Array.from(
      { length: threads },
      () =>
        new Promise<void>((resolve, reject) => {
          const worker = new Worker(new URL("./draw-worker.ts", import.meta.url), {
            workerData: textures,
          });
          const next = () => {
            const job = waiting.pop();
            if (job) worker.postMessage(job);
            else worker.terminate().then(() => resolve(), reject);
          };
          worker.on("message", next);
          worker.on("error", reject);
          next();
        }),
    ),
  );
}

/**
 * Draws what is missing from `kept`, then makes `published` hold the pictures in use and no others.
 * `others` are pictures already in `kept` that the site needs too. Returns how many sheets had to be drawn.
 */
export async function publishSheets(
  jobs: readonly Job[],
  { raw, kept, published }: { raw: string; kept: string; published: string },
  others: readonly string[] = [],
): Promise<number> {
  const wanted = new Map(jobs.map((job) => [job.files[0]?.name ?? "", job] as const));
  const missing = [...wanted.values()].filter((job) =>
    job.files.some((f) => !existsSync(join(kept, f.name))),
  );
  await drawAll(
    missing.map(({ drawing, files }) => ({
      drawing,
      files: files.map((f) => ({ path: join(kept, f.name), width: f.width })),
    })),
    raw,
    join(kept, "world"),
  );
  const names = new Set([
    ...others,
    ...[...wanted.values()].flatMap((job) => job.files.map((f) => f.name)),
  ]);
  for (const name of names)
    if (!existsSync(join(published, name))) copyFileSync(join(kept, name), join(published, name));
  for (const old of readdirSync(published)) if (!names.has(old)) rmSync(join(published, old));
  return missing.length;
}

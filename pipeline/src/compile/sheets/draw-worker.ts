import { parentPort, workerData } from "node:worker_threads";
import { type Drawing, drawSheet } from "./draw.ts";
import type { Textures } from "./textures.ts";

export interface SheetJob {
  drawing: Drawing;
  files: { path: string; width: number }[];
}

const port = parentPort;
if (!port) throw new Error("draw-worker.ts runs only as a worker thread");
const textures = workerData as Textures;
port.on("message", async ({ drawing, files }: SheetJob) => {
  await drawSheet(drawing, textures, files);
  port.postMessage("drawn");
});

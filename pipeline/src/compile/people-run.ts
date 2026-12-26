import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { EntitySummariesSchema, type Qid } from "@palimpsest/schema";
import {
  fetchPeoplePool,
  harvestPeopleIntoVault,
  type LabelEntry,
  loadPeopleLabels,
  loadPeoplePool,
} from "../sources/index.ts";
import { Vault } from "../vault/index.ts";
import { PEOPLE_SUPPLEMENT } from "./catalogs/people-supplement.ts";
import { assignPeopleSlugs, type SelectedPerson, selectPeople } from "./people-select.ts";
import {
  loadPeopleGround,
  PEOPLE_PASS_ID,
  PEOPLE_PROMPT_VERSION,
  type PeopleGround,
  type PersonWriteOutcome,
  preparePersonPacket,
  writePersonProfile,
} from "./people-synthesis.ts";

const DEFAULT_MODEL = "meta/muse-ember-1.1";

type SluggedEntity = { slug: string; qid?: Qid | undefined };

/** The curated pages of the last build. People of the Age have a list of their own, so are not in it. */
function lastBuiltEntities(rootDir: string): SluggedEntity[] {
  const file = join(rootDir, "data/api/v1/entities-index.json");
  return existsSync(file)
    ? EntitySummariesSchema.parse(JSON.parse(readFileSync(file, "utf8")))
    : [];
}

/** Who was chosen, and each one's address. People who already have a curated page keep it. */
export function loadPeopleSelection(
  rootDir: string,
  curated: readonly SluggedEntity[] = lastBuiltEntities(rootDir),
) {
  const selection = selectPeople(loadPeoplePool(join(rootDir, "data/raw")), {
    supplement: PEOPLE_SUPPLEMENT,
  });
  const existing = {
    byQid: new Map(curated.flatMap((e): [Qid, string][] => (e.qid ? [[e.qid, e.slug]] : []))),
    all: new Set(curated.map((e) => e.slug)),
  };
  const ordered = [...selection.people].sort((a, b) => Number(a.reserve) - Number(b.reserve));
  const slugs = assignPeopleSlugs(ordered, existing.byQid, existing.all);
  return { selection, ordered, slugs, existing };
}

interface WriteArgs {
  limit?: number;
  concurrency: number;
  qids?: Qid[];
  force: boolean;
  model: string;
}

/** Applies an option that takes a value; false when `a` is not one or its value is missing. */
function applyValueOption(out: WriteArgs, a: string | undefined, v: string | undefined): boolean {
  if (!v) return false;
  if (a === "--limit") out.limit = Number(v);
  else if (a === "--concurrency") out.concurrency = Number(v);
  else if (a === "--qids") out.qids = v.split(",") as Qid[];
  else if (a === "--model") out.model = v;
  else return false;
  return true;
}

function parseWriteArgs(args: readonly string[]): WriteArgs {
  const out: WriteArgs = { concurrency: 8, force: false, model: DEFAULT_MODEL };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (applyValueOption(out, a, args[i + 1])) i += 1;
    else if (a === "--force") out.force = true;
    else throw new Error(`Unknown people write option "${a}"`);
  }
  return out;
}

type WriteTally = Record<"published" | "rejected" | "skipped" | "notNeeded" | "failed", number>;

interface WriteContext {
  vault: Vault;
  labels: ReadonlyMap<Qid, LabelEntry>;
  ground: PeopleGround;
  logPath: string;
  model: string;
  tally: WriteTally;
  done: Map<string, number>;
}

const cellOf = (p: SelectedPerson) => `${p.era}|${p.region}`;

/** Curated figures (rank -1) sit outside the cell quotas, so they never count towards one. */
function countDone(done: Map<string, number>, p: SelectedPerson): void {
  if (p.rank >= 0) done.set(cellOf(p), (done.get(cellOf(p)) ?? 0) + 1);
}

function tallyKey(status: PersonWriteOutcome["status"]): "published" | "rejected" | "skipped" {
  if (status === "published") return "published";
  return status === "rejected" ? "rejected" : "skipped";
}

/**
 * Write one profile and log the outcome. Returns false when the packet was skipped before
 * writing, which stays out of the progress count line.
 */
async function writeOnePerson(
  ctx: WriteContext,
  p: SelectedPerson,
  slug: string,
): Promise<boolean> {
  const { vault, logPath, tally } = ctx;
  const started = Date.now();
  try {
    const packet = await preparePersonPacket(vault, p, slug, ctx.labels, ctx.ground);
    if ("skip" in packet) {
      tally.skipped += 1;
      appendFileSync(
        logPath,
        `${JSON.stringify({ qid: p.qid, slug, status: "skipped", reason: packet.skip })}\n`,
      );
      return false;
    }
    const out = await writePersonProfile(packet, ctx.model);
    tally[tallyKey(out.status)] += 1;
    if (out.record) {
      await vault.putEnrichmentPass(out.record);
      countDone(ctx.done, p);
    }
    const { record: _r, ...rest } = out;
    appendFileSync(
      logPath,
      `${JSON.stringify({ qid: p.qid, slug, ...rest, ms: Date.now() - started, at: new Date().toISOString() })}\n`,
    );
  } catch (error) {
    tally.failed += 1;
    appendFileSync(
      logPath,
      `${JSON.stringify({ qid: p.qid, slug, status: "failed", reason: String(error).slice(0, 300) })}\n`,
    );
  }
  return true;
}

/**
 * Write profiles until each era-region cell has its quota, taking reserves in rank order when a
 * main pick is skipped (thin evidence) or rejected by the gates.
 */
async function runPeopleWrite(rootDir: string, args: WriteArgs): Promise<void> {
  const { ordered, slugs, existing, selection } = loadPeopleSelection(rootDir);
  const labels = loadPeopleLabels(join(rootDir, "data/raw"));
  const ground = loadPeopleGround(rootDir);
  const vault = new Vault(join(rootDir, "data/vault"));
  const logPath = join(rootDir, "data/research/people-write-log.jsonl");
  mkdirSync(join(rootDir, "data/research"), { recursive: true });

  const need = new Map<string, number>();
  for (const [era, regions] of Object.entries(selection.quotas)) {
    for (const [region, q] of Object.entries(regions)) need.set(`${era}|${region}`, q);
  }
  const done = new Map<string, number>();
  const isDone = async (p: SelectedPerson, slug: string) => {
    if (existing.byQid.has(p.qid)) return true;
    const rec = await vault.getEnrichmentPass("entity", slug, PEOPLE_PASS_ID);
    return Boolean(rec && rec.promptVersion === PEOPLE_PROMPT_VERSION);
  };
  const queue: SelectedPerson[] = [];
  for (const p of ordered) {
    if (args.qids && !args.qids.includes(p.qid)) continue;
    const slug = slugs.get(p.qid) as string;
    if (!args.force && (await isDone(p, slug))) {
      countDone(done, p);
      continue;
    }
    queue.push(p);
  }
  // Main picks and curated figures first, then reserves cell by cell.
  queue.sort((a, b) => Number(a.reserve) - Number(b.reserve) || a.rank - b.rank);
  const todo = queue.slice(0, args.limit);
  console.log(
    `People write: ${todo.length} queued (${args.model}), ${queue.length - todo.length} held back`,
  );

  let next = 0;
  const tally: WriteTally = { published: 0, rejected: 0, skipped: 0, notNeeded: 0, failed: 0 };
  const ctx: WriteContext = { vault, labels, ground, logPath, model: args.model, tally, done };
  const cellFull = (cell: string) => (done.get(cell) ?? 0) >= (need.get(cell) ?? 0);
  const worker = async () => {
    while (next < todo.length) {
      const p = todo[next++];
      if (!p) break;
      if (p.reserve && !args.qids && cellFull(cellOf(p))) {
        tally.notNeeded += 1;
        continue;
      }
      if (!(await writeOnePerson(ctx, p, slugs.get(p.qid) as string))) continue;
      const n = Object.values(tally).reduce((s, x) => s + x, 0);
      if (n % 25 === 0) console.log(`  people write: ${n}/${todo.length} ${JSON.stringify(tally)}`);
    }
  };
  try {
    await Promise.all(Array.from({ length: args.concurrency }, worker));
  } finally {
    vault.close();
  }
  console.log(
    `People write done: ${JSON.stringify(tally)}; log in data/research/people-write-log.jsonl`,
  );
}

/** CLI entry points for People of the Age (BUILD_PLAN §17): pool, select, harvest, write. */
export async function runPeopleCommand(sub: string | undefined, args: readonly string[]) {
  const root = process.cwd();
  const rawDir = join(root, "data/raw");
  if (sub === "pool") {
    const path = await fetchPeoplePool(rawDir);
    console.log(`People pool written to ${path}`);
    return;
  }
  if (sub === "write") {
    await runPeopleWrite(root, parseWriteArgs(args));
    return;
  }
  const { selection, ordered } = loadPeopleSelection(root);
  if (sub === "select") {
    const dir = join(root, "data/research");
    mkdirSync(dir, { recursive: true });
    const lines = selection.people.map((p) =>
      [
        p.era,
        p.region,
        p.rank,
        p.reserve ? "reserve" : "main",
        p.sitelinks,
        p.focalYear,
        p.qid,
        p.label,
      ].join("\t"),
    );
    writeFileSync(join(dir, "people-selection.tsv"), `${lines.join("\n")}\n`);
    const main = selection.people.filter((p) => !p.reserve).length;
    console.log(
      `Selected ${main} people (+${selection.people.length - main} reserves); list in data/research/people-selection.tsv`,
    );
    console.table(selection.quotas);
    return;
  }
  if (sub === "harvest") {
    const limit = args[0] ? Number(args[0]) : undefined;
    const vault = new Vault(join(root, "data/vault"));
    try {
      const res = await harvestPeopleIntoVault(vault, rawDir, ordered.slice(0, limit));
      console.log(`People harvest: ${res.pages} new Wikipedia pages, ${res.failed.length} failed`);
      if (res.failed.length > 0) console.error(res.failed.slice(0, 40).join("\n"));
    } finally {
      vault.close();
    }
    return;
  }
  throw new Error(
    "Usage: people <pool|select|harvest [limit]|write [--limit N] [--concurrency N] [--qids Q1,Q2] [--force]>",
  );
}

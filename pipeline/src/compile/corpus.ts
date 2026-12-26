import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import {
  EnrichmentPassRecordSchema,
  PolityBriefOverlaySchema,
  SynthesisOverlaySchema,
} from "@palimpsest/schema";
import { Vault } from "../vault/index.ts";

/**
 * The words of the site, kept in the repository. The vault in `data/` is too large for GitHub, but
 * most of it is copies of public pages. What cannot be fetched again is what was written from
 * them: that is saved here as one line per text, so a change to a text shows as a changed line.
 */
const FILES = [
  "research/vision-guides-ember.jsonl",
  "research/short-histories-ember.jsonl",
  "research/library-descriptions-ember.jsonl",
  "research/page-dates.json",
  "research/people-selection.tsv",
  "raw/wikidata-people/manifest.json",
  "raw/wikidata-people/labels.tsv",
] as const;
/** Too long for GitHub as it is, so kept zipped. */
const ZIPPED = "raw/wikidata-people/pool.tsv";

const SOURCE_COLUMNS = ["source", "key", "revision", "retrieved", "licence", "sha256"] as const;

export async function saveCorpus(root: string): Promise<{ texts: number; sources: number }> {
  const corpus = join(root, "corpus");
  const missing = [...FILES, ZIPPED].filter((f) => !existsSync(join(root, "data", f)));
  if (missing.length > 0) throw new Error(`Not saved, missing from data/: ${missing.join(", ")}`);
  const vault = new Vault(join(root, "data/vault"));
  try {
    const written = Map.groupBy(await vault.listWritten(), (t) => t.group);
    if (written.size === 0) throw new Error("Not saved: the vault holds no written texts");
    const pins = vault.listPins();
    rmSync(join(corpus, "written"), { recursive: true, force: true });
    mkdirSync(join(corpus, "written"), { recursive: true });
    for (const [group, texts] of written) {
      const lines = texts.map((t) => `${t.json}\n`).join("");
      writeFileSync(join(corpus, "written", `${group}.jsonl`), lines);
    }
    const rows = pins.map((pin) => SOURCE_COLUMNS.map((c) => pin[c].replace(/\s+/g, " ")));
    const table = [SOURCE_COLUMNS, ...rows].map((r) => `${r.join("\t")}\n`).join("");
    writeFileSync(join(corpus, "sources.tsv"), table);
    for (const file of FILES) {
      mkdirSync(dirname(join(corpus, file)), { recursive: true });
      copyFileSync(join(root, "data", file), join(corpus, file));
    }
    writeFileSync(
      join(corpus, `${ZIPPED}.gz`),
      gzipSync(readFileSync(join(root, "data", ZIPPED)), { level: 9 }),
    );
    return { texts: [...written.values()].flat().length, sources: pins.length };
  } finally {
    vault.close();
  }
}

/** Fills in only what is absent, so newer work in `data/` is never written over. */
export async function restoreCorpus(
  root: string,
): Promise<{ texts: number; files: number; kept: number }> {
  const written = join(root, "corpus/written");
  const vault = new Vault(join(root, "data/vault"));
  const done = { texts: 0, files: 0, kept: 0 };
  try {
    for (const name of readdirSync(written)) {
      const group = name.replace(/\.jsonl$/, "");
      const lines = readFileSync(join(written, name), "utf8").split("\n").filter(Boolean);
      for (const line of lines) {
        done[(await restoreText(vault, group, JSON.parse(line))) ? "texts" : "kept"]++;
      }
    }
  } finally {
    vault.close();
  }
  for (const file of [...FILES, ZIPPED]) done[restoreFile(root, file) ? "files" : "kept"]++;
  return done;
}

function restoreFile(root: string, file: string): boolean {
  const target = join(root, "data", file);
  if (existsSync(target)) return false;
  mkdirSync(dirname(target), { recursive: true });
  const saved = join(root, "corpus", file);
  if (file === ZIPPED) writeFileSync(target, gunzipSync(readFileSync(`${saved}.gz`)));
  else copyFileSync(saved, target);
  return true;
}

async function restoreText(vault: Vault, group: string, raw: unknown): Promise<boolean> {
  if (group === "story") {
    const text = SynthesisOverlaySchema.parse(raw);
    if (await vault.getSynthesis(text.slug)) return false;
    await vault.putSynthesis(text);
  } else if (group === "realm") {
    const text = PolityBriefOverlaySchema.parse(raw);
    if (await vault.getPolitySynthesis(text.slug)) return false;
    await vault.putPolitySynthesis(text);
  } else {
    const text = EnrichmentPassRecordSchema.parse(raw);
    if (await vault.getEnrichmentPass(text.targetKind, text.slug, text.passId)) return false;
    await vault.putEnrichmentPass(text);
  }
  return true;
}

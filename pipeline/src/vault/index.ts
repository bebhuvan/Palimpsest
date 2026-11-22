import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  type Qid,
  QidSchema,
  type SourceKind,
  type SourcePin,
  SourcePinSchema,
  type SynthesisOverlay,
  SynthesisOverlaySchema,
} from "@atlas/schema";

const ENCODER = new TextEncoder();
const DECODER = new TextDecoder();

export type VaultGetResult =
  | { status: "hit"; pin: SourcePin; bytes: Uint8Array }
  | { status: "unpinned" }
  | { status: "missing"; pin: SourcePin };

const PIN_COLUMNS = "source, key, revision, retrieved, sha256, licence";
const SELECT_PIN = `SELECT ${PIN_COLUMNS} FROM pins WHERE source = ? AND key = ?`;
const UPSERT_PIN = `INSERT INTO pins (${PIN_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(source, key) DO UPDATE SET
    revision = excluded.revision,
    retrieved = excluded.retrieved,
    sha256 = excluded.sha256,
    licence = excluded.licence`;

function digestHex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isEnoent(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

/**
 * Content-addressed SQLite + blob store pinning source revisions by SHA-256,
 * plus an incremental O(1) sitelink index (`site, title -> qid`).
 */
export class Vault {
  private readonly objectsRoot: string;
  private readonly db: DatabaseSync;

  constructor(root: string) {
    this.objectsRoot = join(root, "objects");
    mkdirSync(this.objectsRoot, { recursive: true });
    this.db = new DatabaseSync(join(root, "pins.sqlite"));
    this.db.exec("PRAGMA busy_timeout = 30000");
    this.db.exec("PRAGMA journal_mode = WAL");
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS pins (
        source TEXT NOT NULL,
        key TEXT NOT NULL,
        revision TEXT NOT NULL,
        retrieved TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        licence TEXT NOT NULL,
        PRIMARY KEY (source, key)
      )`,
    );
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS wikidata_indexed (
        qid TEXT PRIMARY KEY,
        sha256 TEXT NOT NULL
      )`,
    );
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS wikidata_sitelinks (
        site TEXT NOT NULL,
        title TEXT NOT NULL,
        qid TEXT NOT NULL,
        PRIMARY KEY (site, title)
      )`,
    );
    this.db.exec("CREATE INDEX IF NOT EXISTS idx_sitelinks_qid ON wikidata_sitelinks(qid)");
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS syntheses (
        slug TEXT PRIMARY KEY,
        model TEXT NOT NULL,
        prompt_version TEXT NOT NULL,
        evidence_sha256 TEXT NOT NULL,
        synthesized_at TEXT NOT NULL,
        sha256 TEXT NOT NULL
      )`,
    );
  }

  async put(pin: Omit<SourcePin, "sha256">, bytes: Uint8Array): Promise<SourcePin> {
    const declared = SourcePinSchema.omit({ sha256: true }).parse(pin);
    const full = SourcePinSchema.parse({ ...declared, sha256: digestHex(bytes) });
    await this.storeObject(full.sha256, bytes);
    this.db
      .prepare(UPSERT_PIN)
      .run(full.source, full.key, full.revision, full.retrieved, full.sha256, full.licence);
    return full;
  }

  async get(source: SourceKind, key: string): Promise<VaultGetResult> {
    const row = this.db.prepare(SELECT_PIN).get(source, key);
    if (row === undefined) return { status: "unpinned" };
    const pin = SourcePinSchema.parse(row);
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(await readFile(this.objectPath(pin.sha256)));
    } catch (error) {
      if (isEnoent(error)) return { status: "missing", pin };
      throw error;
    }
    const found = digestHex(bytes);
    if (found !== pin.sha256) {
      throw new Error(
        `vault corruption for ${source}:${key}: pinned ${pin.sha256}, found ${found}`,
      );
    }
    return { status: "hit", pin, bytes };
  }

  /** Incrementally index pinned Wikidata sitelinks into SQLite (`0` work on repeat offline runs). */
  async ensureSitelinkIndex(
    extract: (bytes: Uint8Array) => Record<string, string>,
  ): Promise<number> {
    const stale = this.db
      .prepare(
        `SELECT p.key AS qid, p.sha256 AS sha256
         FROM pins p
         LEFT JOIN wikidata_indexed w ON p.key = w.qid
         WHERE p.source = 'wikidata' AND (w.sha256 IS NULL OR w.sha256 != p.sha256)`,
      )
      .all() as { qid: string; sha256: string }[];
    if (stale.length === 0) return 0;

    const delSitelinks = this.db.prepare("DELETE FROM wikidata_sitelinks WHERE qid = ?");
    const insSitelink = this.db.prepare(
      "INSERT OR REPLACE INTO wikidata_sitelinks (site, title, qid) VALUES (?, ?, ?)",
    );
    const insIndexed = this.db.prepare(
      "INSERT OR REPLACE INTO wikidata_indexed (qid, sha256) VALUES (?, ?)",
    );

    this.db.exec("BEGIN IMMEDIATE");
    try {
      for (const row of stale) {
        const bytes = await this.readVerifiedObject(row.sha256, row.qid);
        if (bytes === undefined) continue;
        delSitelinks.run(row.qid);
        for (const [site, title] of Object.entries(extract(bytes))) {
          insSitelink.run(site, title, row.qid);
        }
        insIndexed.run(row.qid, row.sha256);
      }
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
    return stale.length;
  }

  qidForSitelink(site: string, title: string): Qid | undefined {
    const row = this.db
      .prepare("SELECT qid FROM wikidata_sitelinks WHERE site = ? AND title = ?")
      .get(site, title) as { qid?: string } | undefined;
    if (row?.qid === undefined) return undefined;
    const parsed = QidSchema.safeParse(row.qid);
    return parsed.success ? parsed.data : undefined;
  }

  listSitelinks(site: string): Array<{ qid: Qid; title: string }> {
    const rows = this.db
      .prepare("SELECT qid, title FROM wikidata_sitelinks WHERE site = ? ORDER BY title ASC")
      .all(site) as Array<{ qid: string; title: string }>;
    return this.parseQidTitleRows(rows);
  }

  listPinnedEnWikiPairs(): Array<{ qid: Qid; title: string }> {
    const rows = this.db
      .prepare(
        `SELECT DISTINCT s.qid AS qid, s.title AS title
         FROM pins p
         JOIN wikidata_sitelinks s ON s.site = 'enwiki' AND 'en:' || s.title = p.key
         JOIN pins wd ON wd.source = 'wikidata' AND wd.key = s.qid
         WHERE p.source = 'wikipedia'`,
      )
      .all() as Array<{ qid: string; title: string }>;
    return this.parseQidTitleRows(rows);
  }

  private parseQidTitleRows(
    rows: readonly { qid: string; title: string }[],
  ): Array<{ qid: Qid; title: string }> {
    return rows.flatMap((row) => {
      const parsed = QidSchema.safeParse(row.qid);
      return parsed.success ? [{ qid: parsed.data, title: row.title }] : [];
    });
  }

  async putSynthesis(overlay: SynthesisOverlay): Promise<string> {
    const valid = SynthesisOverlaySchema.parse(overlay);
    const bytes = ENCODER.encode(JSON.stringify(valid));
    const sha256 = digestHex(bytes);
    await this.storeObject(sha256, bytes);
    this.db
      .prepare(
        `INSERT INTO syntheses (slug, model, prompt_version, evidence_sha256, synthesized_at, sha256)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET
           model = excluded.model,
           prompt_version = excluded.prompt_version,
           evidence_sha256 = excluded.evidence_sha256,
           synthesized_at = excluded.synthesized_at,
           sha256 = excluded.sha256`,
      )
      .run(
        valid.slug,
        valid.model,
        valid.promptVersion,
        valid.evidenceSha256,
        valid.synthesizedAt,
        sha256,
      );
    return sha256;
  }

  async getSynthesis(slug: string): Promise<SynthesisOverlay | undefined> {
    const row = this.db.prepare("SELECT sha256 FROM syntheses WHERE slug = ?").get(slug) as
      | { sha256?: string }
      | undefined;
    if (row?.sha256 === undefined) return undefined;
    const bytes = await this.readVerifiedObject(row.sha256, `synthesis:${slug}`);
    if (bytes === undefined) {
      throw new Error(`vault missing synthesis blob for ${slug}: ${row.sha256}`);
    }
    return SynthesisOverlaySchema.parse(JSON.parse(DECODER.decode(bytes)));
  }

  close(): void {
    this.db.close();
  }

  private async readVerifiedObject(sha256: string, label: string): Promise<Uint8Array | undefined> {
    try {
      const bytes = new Uint8Array(await readFile(this.objectPath(sha256)));
      if (digestHex(bytes) !== sha256) {
        throw new Error(`vault corruption while indexing ${label}`);
      }
      return bytes;
    } catch (error) {
      if (isEnoent(error)) return undefined;
      throw error;
    }
  }

  private async storeObject(sha256: string, bytes: Uint8Array): Promise<void> {
    const target = this.objectPath(sha256);
    try {
      const existing = new Uint8Array(await readFile(target));
      if (digestHex(existing) === sha256) return;
    } catch (error) {
      if (!isEnoent(error)) throw error;
    }
    const shard = dirname(target);
    await mkdir(shard, { recursive: true });
    const temp = join(shard, `${sha256}.${randomUUID()}.tmp`);
    await writeFile(temp, bytes);
    await rename(temp, target);
  }

  private objectPath(sha256: string): string {
    return join(this.objectsRoot, sha256.slice(0, 2), sha256);
  }
}

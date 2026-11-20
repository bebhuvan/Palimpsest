import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { type SourceKind, type SourcePin, SourcePinSchema } from "@atlas/schema";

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
 * Content-addressed SQLite + blob store pinning source revisions by SHA-256.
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

  close(): void {
    this.db.close();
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

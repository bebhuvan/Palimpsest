import { Database } from "bun:sqlite";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { type Source, type SourcePin, SourcePinSchema } from "@palimpsest/contracts";

export type VaultGetResult =
  | { status: "hit"; pin: SourcePin; bytes: Uint8Array }
  | { status: "unpinned" }
  | { status: "missing"; pin: SourcePin };

const PIN_COLUMNS = "source, key, revision, retrieved, sha256, licence";
const SELECT_PIN = `SELECT ${PIN_COLUMNS} FROM pins WHERE source = ? AND key = ?`;
const SELECT_PINS = `SELECT ${PIN_COLUMNS} FROM pins ORDER BY source, key`;
const SELECT_PINS_BY_SOURCE = `SELECT ${PIN_COLUMNS} FROM pins WHERE source = ? ORDER BY source, key`;
const UPSERT_PIN = `INSERT INTO pins (${PIN_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?)
  ON CONFLICT(source, key) DO UPDATE SET
    revision = excluded.revision,
    retrieved = excluded.retrieved,
    sha256 = excluded.sha256,
    licence = excluded.licence`;

/** The one digest definition every consumer of vault bytes hashes with. */
export function digestHex(bytes: Uint8Array): string {
  return new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
}

// A vanished object is a normal state for the cache, not an error; anything else is not.
function isEnoent(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

/**
 * Content-addressed cache of every byte the pipeline fetched, plus a SQLite index
 * pinning each source key to one digest. Objects are immutable; a new revision of a
 * key points at a new object and the old bytes stay for other keys that still need them.
 */
export class Vault {
  private readonly objectsRoot: string;
  private readonly db: Database;

  constructor(root: string) {
    this.objectsRoot = join(root, "objects");
    // The objects root is created eagerly so callers can count what a failed put wrote.
    mkdirSync(this.objectsRoot, { recursive: true });
    this.db = new Database(join(root, "pins.sqlite"), { create: true });
    // Several unit runs share one vault; a writer waits for another's short write lock rather
    // than failing the run (a year run and two place runs collided, 2026-09-28). Set first: the
    // WAL switch below takes a lock too, and runs launched together race for it.
    this.db.exec("PRAGMA busy_timeout = 30000");
    // WAL keeps reads unblocked while a build writes pins; the index is single-file otherwise.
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
    // Validate before touching disk or the index: a refused licence must write nothing.
    const declared = SourcePinSchema.omit({ sha256: true }).parse(pin);
    const full = SourcePinSchema.parse({ ...declared, sha256: digestHex(bytes) });
    await this.storeObject(full.sha256, bytes);
    this.upsertPin(full);
    return full;
  }

  async get(source: Source, key: string): Promise<VaultGetResult> {
    const pin = this.readPin(source, key);
    if (pin === null) return { status: "unpinned" };
    // The read is the existence check: an object can vanish after any separate probe.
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

  pins(source?: Source): SourcePin[] {
    const rows =
      source === undefined
        ? this.db.query(SELECT_PINS).all()
        : this.db.query(SELECT_PINS_BY_SOURCE).all(source);
    return rows.map((row) => SourcePinSchema.parse(row));
  }

  close(): void {
    this.db.close();
  }

  private readPin(source: Source, key: string): SourcePin | null {
    const row = this.db.query(SELECT_PIN).get(source, key);
    return row === null ? null : SourcePinSchema.parse(row);
  }

  private async storeObject(sha256: string, bytes: Uint8Array): Promise<void> {
    const target = this.objectPath(sha256);
    // A correct object is never rewritten; a corrupt one is replaced so recovery is possible.
    if (await this.objectMatches(target, sha256)) return;
    const shard = dirname(target);
    await mkdir(shard, { recursive: true });
    // Same-directory temp then rename: readers never observe a half-written object.
    const temp = join(shard, `${sha256}.${randomUUID()}.tmp`);
    await writeFile(temp, bytes);
    await rename(temp, target);
  }

  private async objectMatches(target: string, sha256: string): Promise<boolean> {
    try {
      return digestHex(new Uint8Array(await readFile(target))) === sha256;
    } catch (error) {
      if (isEnoent(error)) return false;
      throw error;
    }
  }

  private upsertPin(pin: SourcePin): void {
    this.db
      .query(UPSERT_PIN)
      .run(pin.source, pin.key, pin.revision, pin.retrieved, pin.sha256, pin.licence);
  }

  private objectPath(sha256: string): string {
    return join(this.objectsRoot, sha256.slice(0, 2), sha256);
  }
}

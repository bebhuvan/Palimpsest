import { createHash, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import {
  type EnrichmentPassRecord,
  EnrichmentPassRecordSchema,
  type EnrichmentTargetKind,
  type PolityBriefOverlay,
  PolityBriefOverlaySchema,
  type Qid,
  QidSchema,
  type SourceKind,
  type SourcePin,
  SourcePinSchema,
  type SynthesisOverlay,
  SynthesisOverlaySchema,
} from "@palimpsest/schema";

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
  private readonly sitelinkMaps = new Map<string, Map<string, Qid>>();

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
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS polity_syntheses (
        slug TEXT PRIMARY KEY,
        model TEXT NOT NULL,
        prompt_version TEXT NOT NULL,
        evidence_sha256 TEXT NOT NULL,
        synthesized_at TEXT NOT NULL,
        sha256 TEXT NOT NULL
      )`,
    );
    this.db.exec(
      `CREATE TABLE IF NOT EXISTS enrichment_passes (
        target_kind TEXT NOT NULL,
        slug TEXT NOT NULL,
        pass_id TEXT NOT NULL,
        domain TEXT NOT NULL,
        model TEXT NOT NULL,
        prompt_version TEXT NOT NULL,
        evidence_sha256 TEXT NOT NULL,
        evidence_tier TEXT NOT NULL,
        synthesized_at TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        PRIMARY KEY (target_kind, slug, pass_id)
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
      this.sitelinkMaps.clear();
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
    return stale.length;
  }

  private getSitelinkMap(site: string): Map<string, Qid> {
    const cached = this.sitelinkMaps.get(site);
    if (cached) return cached;
    const map = new Map<string, Qid>();
    const rows = this.db
      .prepare("SELECT title, qid FROM wikidata_sitelinks WHERE site = ?")
      .all(site) as Array<{ title: string; qid: string }>;
    for (const row of rows) {
      if (/^Q[1-9]\d*$/.test(row.qid)) map.set(row.title, row.qid as Qid);
    }
    this.sitelinkMaps.set(site, map);
    return map;
  }

  qidForSitelink(site: string, title: string): Qid | undefined {
    return this.getSitelinkMap(site).get(title);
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

  private async storeSynthesisRow(
    table: "syntheses" | "polity_syntheses",
    overlay: {
      slug: string;
      model: string;
      promptVersion: string;
      evidenceSha256: string;
      synthesizedAt: string;
    },
  ): Promise<string> {
    const bytes = ENCODER.encode(JSON.stringify(overlay));
    const sha256 = digestHex(bytes);
    await this.storeObject(sha256, bytes);
    this.db
      .prepare(
        `INSERT INTO ${table} (slug, model, prompt_version, evidence_sha256, synthesized_at, sha256)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(slug) DO UPDATE SET
           model = excluded.model,
           prompt_version = excluded.prompt_version,
           evidence_sha256 = excluded.evidence_sha256,
           synthesized_at = excluded.synthesized_at,
           sha256 = excluded.sha256`,
      )
      .run(
        overlay.slug,
        overlay.model,
        overlay.promptVersion,
        overlay.evidenceSha256,
        overlay.synthesizedAt,
        sha256,
      );
    return sha256;
  }

  private async readSynthesisRow<T>(
    table: "syntheses" | "polity_syntheses",
    slug: string,
    parse: (raw: unknown) => T,
  ): Promise<T | undefined> {
    const row = this.db.prepare(`SELECT sha256 FROM ${table} WHERE slug = ?`).get(slug) as
      | { sha256?: string }
      | undefined;
    if (row?.sha256 === undefined) return undefined;
    const bytes = await this.readVerifiedObject(row.sha256, `${table}:${slug}`);
    if (bytes === undefined) {
      throw new Error(`vault missing ${table} blob for ${slug}: ${row.sha256}`);
    }
    return parse(JSON.parse(DECODER.decode(bytes)));
  }

  async putSynthesis(overlay: SynthesisOverlay): Promise<string> {
    return this.storeSynthesisRow("syntheses", SynthesisOverlaySchema.parse(overlay));
  }

  async getSynthesis(slug: string): Promise<SynthesisOverlay | undefined> {
    return this.readSynthesisRow("syntheses", slug, (raw) => SynthesisOverlaySchema.parse(raw));
  }

  async putPolitySynthesis(overlay: PolityBriefOverlay): Promise<string> {
    return this.storeSynthesisRow("polity_syntheses", PolityBriefOverlaySchema.parse(overlay));
  }

  async getPolitySynthesis(slug: string): Promise<PolityBriefOverlay | undefined> {
    return this.readSynthesisRow("polity_syntheses", slug, (raw) =>
      PolityBriefOverlaySchema.parse(raw),
    );
  }

  async putEnrichmentPass(record: EnrichmentPassRecord): Promise<string> {
    const parsed = EnrichmentPassRecordSchema.parse(record);
    const bytes = ENCODER.encode(JSON.stringify(parsed));
    const sha256 = digestHex(bytes);
    await this.storeObject(sha256, bytes);
    this.db
      .prepare(
        `INSERT INTO enrichment_passes (
          target_kind, slug, pass_id, domain, model, prompt_version,
          evidence_sha256, evidence_tier, synthesized_at, sha256
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(target_kind, slug, pass_id) DO UPDATE SET
          domain = excluded.domain,
          model = excluded.model,
          prompt_version = excluded.prompt_version,
          evidence_sha256 = excluded.evidence_sha256,
          evidence_tier = excluded.evidence_tier,
          synthesized_at = excluded.synthesized_at,
          sha256 = excluded.sha256`,
      )
      .run(
        parsed.targetKind,
        parsed.slug,
        parsed.passId,
        parsed.domain,
        parsed.model,
        parsed.promptVersion,
        parsed.evidenceSha256,
        parsed.evidenceTier,
        parsed.synthesizedAt,
        sha256,
      );
    return sha256;
  }

  async getEnrichmentPass(
    targetKind: EnrichmentTargetKind,
    slug: string,
    passId: string,
  ): Promise<EnrichmentPassRecord | undefined> {
    const row = this.db
      .prepare(
        "SELECT sha256 FROM enrichment_passes WHERE target_kind = ? AND slug = ? AND pass_id = ?",
      )
      .get(targetKind, slug, passId) as { sha256?: string } | undefined;
    if (row?.sha256 === undefined) return undefined;
    const bytes = await this.readVerifiedObject(
      row.sha256,
      `enrichment:${targetKind}:${slug}:${passId}`,
    );
    if (bytes === undefined) {
      throw new Error(
        `vault missing enrichment_passes blob for ${targetKind}/${slug}/${passId}: ${row.sha256}`,
      );
    }
    return EnrichmentPassRecordSchema.parse(JSON.parse(DECODER.decode(bytes)));
  }

  getEnrichmentCounts(): {
    dossiers: number;
    polities: number;
    passes: Array<{ passId: string; targetKind: string; promptVersion: string; count: number }>;
  } {
    const dRow = this.db.prepare("SELECT COUNT(*) AS n FROM syntheses").get() as { n: number };
    const pRow = this.db.prepare("SELECT COUNT(*) AS n FROM polity_syntheses").get() as {
      n: number;
    };
    const passRows = this.db
      .prepare(
        `SELECT pass_id AS passId, target_kind AS targetKind, prompt_version AS promptVersion, COUNT(*) AS count
         FROM enrichment_passes GROUP BY pass_id, target_kind, prompt_version ORDER BY pass_id`,
      )
      .all() as Array<{ passId: string; targetKind: string; promptVersion: string; count: number }>;
    return { dossiers: dRow.n, polities: pRow.n, passes: passRows };
  }

  getPinnedSlugsForPass(
    targetKind: EnrichmentTargetKind,
    passId: string,
    promptVersion: string,
  ): Set<string> {
    const rows = this.db
      .prepare(
        "SELECT slug FROM enrichment_passes WHERE target_kind = ? AND pass_id = ? AND prompt_version = ?",
      )
      .all(targetKind, passId, promptVersion) as Array<{ slug: string }>;
    return new Set(rows.map((r) => r.slug));
  }

  /** Every text a model wrote for the site, one group per kind of text, in a settled order. */
  async listWritten(): Promise<Array<{ group: string; slug: string; json: string }>> {
    const rows = this.db
      .prepare(
        `SELECT 'story' AS "group", '' AS kind, slug, sha256 FROM syntheses
         UNION ALL SELECT 'realm', '', slug, sha256 FROM polity_syntheses
         UNION ALL SELECT pass_id, target_kind, slug, sha256 FROM enrichment_passes
         ORDER BY 1, 2, 3`,
      )
      .all() as Array<{ group: string; slug: string; sha256: string }>;
    const written = [];
    for (const { group, slug, sha256 } of rows) {
      const bytes = await this.readVerifiedObject(sha256, `${group}:${slug}`);
      if (bytes === undefined) throw new Error(`vault missing text ${group}:${slug}: ${sha256}`);
      written.push({ group, slug, json: DECODER.decode(bytes) });
    }
    return written;
  }

  /** Which revision of which source page was read, with its licence and fingerprint. */
  listPins(): SourcePin[] {
    const rows = this.db.prepare(`SELECT ${PIN_COLUMNS} FROM pins ORDER BY source, key`).all();
    return rows.map((row) => SourcePinSchema.parse(row));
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

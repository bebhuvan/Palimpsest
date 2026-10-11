import { Database } from "bun:sqlite";
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { statSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SourcePin } from "@palimpsest/contracts";
import { Vault } from "../src/vault";

const DIGEST = (bytes: Uint8Array): string =>
  new Bun.CryptoHasher("sha256").update(bytes).digest("hex");

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

function basePin(overrides: Partial<Omit<SourcePin, "sha256">> = {}): Omit<SourcePin, "sha256"> {
  return {
    source: "wikidata",
    key: "Q1",
    revision: "1",
    retrieved: "2026-09-28",
    licence: "CC0-1.0",
    ...overrides,
  };
}

function objectPath(root: string, sha256: string): string {
  return join(root, "objects", sha256.slice(0, 2), sha256);
}

async function objectFiles(root: string): Promise<string[]> {
  const entries = await readdir(join(root, "objects"), { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => entry.name);
}

describe("vault", () => {
  let root: string;
  let vault: Vault;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "palimpsest-vault-"));
    vault = new Vault(root);
  });

  afterEach(async () => {
    vault.close();
    await rm(root, { recursive: true, force: true });
  });

  test("put then get returns the bytes and the independently computed digest", async () => {
    const content = bytes('{"claim":"constantinople"}');
    const pin = await vault.put(basePin(), content);

    expect(pin.sha256).toBe(DIGEST(content));

    const result = await vault.get("wikidata", "Q1");
    expect(result.status).toBe("hit");
    if (result.status !== "hit") throw new Error("expected a hit");
    expect(result.pin).toEqual(pin);
    expect(result.bytes).toEqual(content);
  });

  test("the same bytes under two keys are stored as one object", async () => {
    const content = bytes("shared payload");
    await vault.put(basePin({ key: "Q1" }), content);
    await vault.put(basePin({ key: "Q2" }), content);

    expect(await objectFiles(root)).toHaveLength(1);
  });

  test("put for an existing key replaces the bytes and revision", async () => {
    await vault.put(basePin({ key: "Q1", revision: "1" }), bytes("first"));
    const replaced = await vault.put(basePin({ key: "Q1", revision: "2" }), bytes("second"));

    const result = await vault.get("wikidata", "Q1");
    expect(result.status).toBe("hit");
    if (result.status !== "hit") throw new Error("expected a hit");
    expect(result.pin).toEqual(replaced);
    expect(result.pin.revision).toBe("2");
    expect(result.bytes).toEqual(bytes("second"));
    expect(vault.pins()).toHaveLength(1);
  });

  test("get for a key never put returns unpinned", async () => {
    expect(await vault.get("wikidata", "Q404")).toEqual({ status: "unpinned" });
  });

  test("a pin whose object file is gone returns missing with the pin", async () => {
    const pin = await vault.put(basePin(), bytes("vanishing"));
    await rm(objectPath(root, pin.sha256));

    expect(await vault.get("wikidata", "Q1")).toEqual({ status: "missing", pin });
  });

  test("an unreadable object is an error, not a missing object", async () => {
    const pin = await vault.put(basePin(), bytes("shadowed"));
    await rm(objectPath(root, pin.sha256));
    await mkdir(objectPath(root, pin.sha256));

    await expect(vault.get("wikidata", "Q1")).rejects.toThrow();
  });

  test("an object whose digest disagrees with the pin throws and names the key and digests", async () => {
    const pin = await vault.put(basePin({ key: "Q42" }), bytes("original"));
    const tampered = bytes("tampered");
    await writeFile(objectPath(root, pin.sha256), tampered);

    await expect(vault.get("wikidata", "Q42")).rejects.toThrow(/Q42/);
    await expect(vault.get("wikidata", "Q42")).rejects.toThrow(pin.sha256);
    await expect(vault.get("wikidata", "Q42")).rejects.toThrow(DIGEST(tampered));
  });

  test("a corrupted object is repaired by re-putting the correct bytes", async () => {
    const content = bytes("recoverable");
    const pin = await vault.put(basePin(), content);
    await writeFile(objectPath(root, pin.sha256), "corrupted");
    await expect(vault.get("wikidata", "Q1")).rejects.toThrow(/corruption/);

    const repaired = await vault.put(basePin(), content);
    expect(repaired.sha256).toBe(pin.sha256);

    const result = await vault.get("wikidata", "Q1");
    expect(result.status).toBe("hit");
    if (result.status !== "hit") throw new Error("expected a hit");
    expect(result.bytes).toEqual(content);
  });

  test("a correct object is never rewritten", async () => {
    const content = bytes("immutable");
    const pin = await vault.put(basePin(), content);
    const path = objectPath(root, pin.sha256);
    const before = statSync(path);

    await vault.put(basePin(), content);

    const after = statSync(path);
    expect(after.ino).toBe(before.ino);
    expect(after.mtimeMs).toBe(before.mtimeMs);
  });

  test("an invalid pin is refused before anything is written", async () => {
    const invalid = { ...basePin(), licence: "GPL-3.0" } as unknown as Omit<SourcePin, "sha256">;

    await expect(vault.put(invalid, bytes("unshippable"))).rejects.toThrow();
    expect(await objectFiles(root)).toHaveLength(0);
    expect(vault.pins()).toHaveLength(0);
  });

  test("pins(source) returns only that source, sorted by key", async () => {
    await vault.put(basePin({ source: "wikidata", key: "Q2" }), bytes("q2"));
    await vault.put(basePin({ source: "wikipedia", key: "en:1543" }), bytes("en"));
    await vault.put(basePin({ source: "wikidata", key: "Q1" }), bytes("q1"));
    await vault.put(basePin({ source: "wikidata", key: "Q10" }), bytes("q10"));

    const keys = vault.pins("wikidata").map((pin) => pin.key);
    expect(keys).toEqual(["Q1", "Q10", "Q2"]);
    expect(vault.pins("wikidata").every((pin) => pin.source === "wikidata")).toBe(true);
  });

  test("a leftover temp file does not break a later put or get", async () => {
    const content = bytes("interrupted");
    const shard = join(root, "objects", DIGEST(content).slice(0, 2));
    await mkdir(shard, { recursive: true });
    await writeFile(join(shard, "interrupted.tmp"), "partial");

    const pin = await vault.put(basePin(), content);
    expect(pin.sha256).toBe(DIGEST(content));

    const result = await vault.get("wikidata", "Q1");
    expect(result.status).toBe("hit");
    if (result.status !== "hit") throw new Error("expected a hit");
    expect(result.bytes).toEqual(content);
    // The stray temp is left alone: the put wrote through its own uniquely named temp.
    expect(await readdir(shard)).toContain("interrupted.tmp");
  });

  test("the pin index runs in WAL mode", () => {
    const db = new Database(join(root, "pins.sqlite"));
    const row = db.query("PRAGMA journal_mode").get() as { journal_mode: string };
    expect(row.journal_mode).toBe("wal");
    db.close();
  });
});

describe("Vault concurrency", () => {
  test("waits for another process's write lock instead of failing", async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-vault-busy-"));
    const vault = new Vault(root);
    try {
      // Another run holds the write lock for a moment, as a concurrent unit build does.
      const holder = Bun.spawn([
        process.execPath,
        "-e",
        `const { Database } = require("bun:sqlite");
         const db = new Database(${JSON.stringify(join(root, "pins.sqlite"))});
         db.exec("BEGIN IMMEDIATE"); console.log("locked");
         await Bun.sleep(400); db.exec("COMMIT");`,
      ]);
      const reader = holder.stdout.getReader();
      await reader.read();
      await vault.put(basePin({ key: "Q1" }), bytes("{}"));
      expect((await vault.get("wikidata", "Q1")).status).toBe("hit");
      await holder.exited;
    } finally {
      vault.close();
      await rm(root, { recursive: true, force: true });
    }
  });

  test("opening waits for another process's lock instead of failing", async () => {
    const root = await mkdtemp(join(tmpdir(), "palimpsest-vault-open-"));
    try {
      // Runs launched together race to switch the index to WAL; that switch must wait too.
      const holder = Bun.spawn([
        process.execPath,
        "-e",
        `const { Database } = require("bun:sqlite");
         const db = new Database(${JSON.stringify(join(root, "pins.sqlite"))}, { create: true });
         db.exec("BEGIN EXCLUSIVE"); db.exec("CREATE TABLE t (x)"); console.log("locked");
         await Bun.sleep(400); db.exec("COMMIT");`,
      ]);
      // A holder that died before locking would let the open pass without testing anything.
      const first = await holder.stdout.getReader().read();
      expect(new TextDecoder().decode(first.value)).toContain("locked");
      const vault = new Vault(root);
      vault.close();
      expect(await holder.exited).toBe(0);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

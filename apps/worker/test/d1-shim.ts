/// <reference types="node" />
import type { DatabaseSync, SQLInputValue } from "node:sqlite";

/** A D1Database over node:sqlite, enough for the worker's routes in tests. */
export function createD1Shim(sqlite: DatabaseSync): D1Database {
  const emptyMeta = (rowsRead = 0): D1Meta & Record<string, unknown> => ({
    duration: 0,
    size_after: 0,
    rows_read: rowsRead,
    rows_written: 0,
    last_row_id: 0,
    changed_db: false,
    changes: 0,
  });

  const makeStmt = (sql: string, params: SQLInputValue[] = []): D1PreparedStatement =>
    ({
      bind: (...values: unknown[]) => makeStmt(sql, values as SQLInputValue[]),
      first: async <T = unknown>(colName?: string): Promise<T | null> => {
        const row = sqlite.prepare(sql).get(...params) as Record<string, unknown> | undefined;
        if (!row) return null;
        return (colName !== undefined ? (row[colName] ?? null) : row) as T | null;
      },
      all: async <T = Record<string, unknown>>(): Promise<D1Result<T>> => {
        const results = sqlite.prepare(sql).all(...params) as T[];
        return { results, success: true, meta: emptyMeta(results.length) };
      },
      run: async <T = Record<string, unknown>>(): Promise<D1Result<T>> => {
        sqlite.prepare(sql).run(...params);
        return { results: [], success: true, meta: emptyMeta(0) };
      },
      raw: async <T = unknown[]>(): Promise<T[]> => {
        const rows = sqlite.prepare(sql).all(...params) as Record<string, unknown>[];
        return rows.map((r) => Object.values(r)) as T[];
      },
    }) as D1PreparedStatement;

  return {
    prepare: (query: string) => makeStmt(query),
    batch: async <T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> =>
      Promise.all(statements.map((s) => s.all<T>())),
    exec: async (query: string): Promise<D1ExecResult> => {
      sqlite.exec(query);
      return { count: 0, duration: 0 };
    },
    withSession: () => {
      throw new Error("not implemented");
    },
    dump: async () => new ArrayBuffer(0),
  };
}

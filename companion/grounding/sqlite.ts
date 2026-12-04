// The one file that touches `node:sqlite` (ADR 0031, CONTEXT D-02). The module is Stability 1.2
// (release candidate) in Node 24, so its API is wrapped here and nowhere else: if it changes, or the
// project moves to another driver, only this adapter moves.
import { DatabaseSync } from "node:sqlite";

export type Row = Record<string, unknown>;
type Param = string | number | bigint | null | Uint8Array;

export interface Db {
  exec(sql: string): void;
  run(sql: string, ...params: Param[]): void;
  all(sql: string, ...params: Param[]): Row[];
  get(sql: string, ...params: Param[]): Row | undefined;
  /** Run `work` in one transaction; rolled back if it throws. */
  transaction(work: () => void): void;
  close(): void;
}

export function openDb(file: string): Db {
  const db = new DatabaseSync(file);
  const statements = new Map<string, ReturnType<DatabaseSync["prepare"]>>();
  const prepare = (sql: string) => {
    let statement = statements.get(sql);
    if (!statement) {
      statement = db.prepare(sql);
      statements.set(sql, statement);
    }
    return statement;
  };
  return {
    exec: (sql) => db.exec(sql),
    run: (sql, ...params) => {
      prepare(sql).run(...params);
    },
    all: (sql, ...params) => prepare(sql).all(...params) as Row[],
    get: (sql, ...params) => prepare(sql).get(...params) as Row | undefined,
    transaction(work) {
      db.exec("BEGIN");
      try {
        work();
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
    close: () => db.close(),
  };
}

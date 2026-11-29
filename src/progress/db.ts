// The learner's local database (ADR 0003, D-01, D-02): one IndexedDB database `tnk`, schema version 1,
// eight tables. Version 1 is one-way: a later change needs a Dexie migration and an export-format
// step, so the table list and index strings below are complete from the first release.
// Only src/progress/store.ts opens this class; app code goes through the ProgressStore interface.
import Dexie, { type DexieOptions, type Table } from "dexie";
import type { TableKeys, TableRows } from "./store.ts";

export const DB_NAME = "tnk";
export const DB_VERSION = 1;

/**
 * Dexie store strings, by table. The first name is the primary key; `++` auto-increments; `*` is a
 * multi-entry index. Indexes follow the queries the UI needs: due today (`dueDay`), cards per
 * lesson, attempts per skill, newest feedback.
 */
export const TABLE_SCHEMA = {
  settings: "key",
  lessonProgress: "lessonId",
  cards: "cardId, dueDay, lessonId",
  reviewLogs: "++id, cardId, reviewedAt",
  attempts: "++id, lessonId, kind, at, *skills",
  studyDays: "day",
  notes: "++id, lessonId",
  feedback: "++id, createdAt",
} as const;

export type TableName = keyof typeof TABLE_SCHEMA;
export const TABLE_NAMES = Object.keys(TABLE_SCHEMA) as TableName[];

export class TnkDb extends Dexie {
  declare settings: Table<TableRows["settings"], TableKeys["settings"]>;
  declare lessonProgress: Table<TableRows["lessonProgress"], TableKeys["lessonProgress"]>;
  declare cards: Table<TableRows["cards"], TableKeys["cards"]>;
  declare reviewLogs: Table<TableRows["reviewLogs"], TableKeys["reviewLogs"]>;
  declare attempts: Table<TableRows["attempts"], TableKeys["attempts"]>;
  declare studyDays: Table<TableRows["studyDays"], TableKeys["studyDays"]>;
  declare notes: Table<TableRows["notes"], TableKeys["notes"]>;
  declare feedback: Table<TableRows["feedback"], TableKeys["feedback"]>;

  /** Tests pass `{ indexedDB, IDBKeyRange }` from fake-indexeddb so each test gets its own database. */
  constructor(options?: DexieOptions) {
    super(DB_NAME, options);
    this.version(DB_VERSION).stores(TABLE_SCHEMA);
  }
}

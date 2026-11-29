// The only way app code reaches local storage (D-01). One `ProgressStore` interface with eight
// tables; this task backs it with Dexie. Queries filter `toArray()` results in TypeScript, since
// the data is a few thousand rows. Later work adds a memory fallback and the blocked status.
import type { Table } from "dexie";
import { TnkDb } from "./db.ts";
import type { LessonProgressRow } from "./lessonProgress.ts";

/** A loosely typed row for a table whose strict schema arrives with the row schemas. */
interface LooseRow {
  [key: string]: unknown;
}

export interface TableRows {
  settings: { key: string; value: unknown };
  lessonProgress: LessonProgressRow;
  cards: LooseRow & { cardId: string };
  reviewLogs: LooseRow & { id?: number };
  attempts: LooseRow & { id?: number };
  studyDays: LooseRow & { day: string };
  notes: LooseRow & { id?: number };
  feedback: LooseRow & { id?: number };
}

export interface ProgressTable<Row, Key> {
  get(key: Key): Promise<Row | undefined>;
  put(row: Row): Promise<Key>;
  add(row: Row): Promise<Key>;
  bulkPut(rows: Row[]): Promise<void>;
  delete(key: Key): Promise<void>;
  toArray(): Promise<Row[]>;
  count(): Promise<number>;
  clear(): Promise<void>;
}

export type StoreStatus = "ready" | "unavailable" | "blocked";

export interface ProgressStore {
  status: StoreStatus;
  settings: ProgressTable<TableRows["settings"], string>;
  lessonProgress: ProgressTable<TableRows["lessonProgress"], string>;
  cards: ProgressTable<TableRows["cards"], string>;
  reviewLogs: ProgressTable<TableRows["reviewLogs"], number>;
  attempts: ProgressTable<TableRows["attempts"], number>;
  studyDays: ProgressTable<TableRows["studyDays"], string>;
  notes: ProgressTable<TableRows["notes"], number>;
  feedback: ProgressTable<TableRows["feedback"], number>;
  /** Run `fn` as one read-write transaction over every table. */
  transaction<T>(fn: (store: ProgressStore) => Promise<T>): Promise<T>;
}

function wrap<Row, Key>(table: Table<Row, Key>): ProgressTable<Row, Key> {
  return {
    get: (key) => table.get(key),
    put: (row) => table.put(row),
    add: (row) => table.add(row),
    bulkPut: async (rows) => {
      await table.bulkPut(rows);
    },
    delete: (key) => table.delete(key),
    toArray: () => table.toArray(),
    count: () => table.count(),
    clear: () => table.clear(),
  };
}

export function dexieStore(db: TnkDb): ProgressStore {
  const store: ProgressStore = {
    status: "ready",
    settings: wrap(db.settings),
    lessonProgress: wrap(db.lessonProgress),
    cards: wrap(db.cards),
    reviewLogs: wrap(db.reviewLogs),
    attempts: wrap(db.attempts),
    studyDays: wrap(db.studyDays),
    notes: wrap(db.notes),
    feedback: wrap(db.feedback),
    transaction: (fn) => db.transaction("rw", db.tables, () => fn(store)),
  };
  return store;
}

/** Open the database once and return the Dexie-backed store; an open failure rejects. */
export async function openProgressStore(): Promise<ProgressStore> {
  const db = new TnkDb();
  await db.open();
  return dexieStore(db);
}

let cached: Promise<ProgressStore> | undefined;

/** The one store for this page session. */
export function getProgressStore(): Promise<ProgressStore> {
  cached ??= openProgressStore();
  return cached;
}

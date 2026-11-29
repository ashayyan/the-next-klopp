// The only way app code reaches local storage (D-01). One `ProgressStore` interface with eight
// tables and two implementations: Dexie over IndexedDB, and a memory store for the browser that has
// no IndexedDB or fails to open it, so a lesson always runs and progress lasts until the window
// closes (status "unavailable", T-06-03). A second tab that upgrades the database sets status
// "blocked". Queries filter `toArray()` results in TypeScript; the data is a few thousand rows.
import Dexie, { type DexieOptions, type Table } from "dexie";
import { TnkDb } from "./db.ts";
import type {
  AttemptRow,
  CardRow,
  FeedbackRow,
  LessonProgressRow,
  NoteRow,
  ReviewLogRow,
  SettingRow,
  StudyDayRow,
} from "./schema.ts";

export interface TableRows {
  settings: SettingRow;
  lessonProgress: LessonProgressRow;
  cards: CardRow;
  reviewLogs: ReviewLogRow;
  attempts: AttemptRow;
  studyDays: StudyDayRow;
  notes: NoteRow;
  feedback: FeedbackRow;
}

export interface TableKeys {
  settings: string;
  lessonProgress: string;
  cards: string;
  reviewLogs: number;
  attempts: number;
  studyDays: string;
  notes: number;
  feedback: number;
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

type Tables = { [K in keyof TableRows]: ProgressTable<TableRows[K], TableKeys[K]> };

export interface ProgressStore extends Tables {
  status: StoreStatus;
  /** Run `fn` as one read-write transaction over every table. */
  transaction<T>(fn: (store: ProgressStore) => Promise<T>): Promise<T>;
}

const TABLES = [
  "settings",
  "lessonProgress",
  "cards",
  "reviewLogs",
  "attempts",
  "studyDays",
  "notes",
  "feedback",
] as const satisfies readonly (keyof TableRows)[];

// ---- status -------------------------------------------------------------------------------------

type StatusListener = (status: StoreStatus) => void;
const listeners = new Set<StatusListener>();

/** Subscribe to status changes of any store (for the "updated in another tab" panel); returns the unsubscribe. */
export function onStoreStatus(listener: StatusListener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setStatus(store: ProgressStore, status: StoreStatus): void {
  if (store.status === status) return;
  store.status = status;
  for (const listener of listeners) listener(status);
}

// ---- first successful write asks for persistent storage (D-05) -----------------------------------

/**
 * Wrap the write methods of every table so the first successful write asks the browser for
 * persistent storage once and records the answer under settings key `persist`. The request runs on a
 * timer, outside the caller's transaction, and any failure is dropped.
 */
function withPersistOnFirstWrite(
  raw: Tables,
  outsideTransaction: (fn: () => void) => void,
): Tables {
  let asked = false;
  const afterWrite = () => {
    if (asked) return;
    asked = true;
    setTimeout(
      () =>
        outsideTransaction(() => {
          void requestPersistence(raw);
        }),
      0,
    );
  };
  const wrapped = {} as Record<string, unknown>;
  for (const name of TABLES) {
    const table = raw[name] as ProgressTable<unknown, unknown>;
    wrapped[name] = {
      ...table,
      put: async (row: unknown) => {
        const key = await table.put(row);
        afterWrite();
        return key;
      },
      add: async (row: unknown) => {
        const key = await table.add(row);
        afterWrite();
        return key;
      },
      bulkPut: async (rows: unknown[]) => {
        await table.bulkPut(rows);
        afterWrite();
      },
    };
  }
  return wrapped as Tables;
}

async function requestPersistence(raw: Tables): Promise<void> {
  try {
    const storage = globalThis.navigator?.storage;
    if (typeof storage?.persist !== "function") return;
    const granted = await storage.persist();
    await raw.settings.put({ key: "persist", value: granted ? "granted" : "refused" });
  } catch {
    // Persistence is a courtesy; a refusal or an error never reaches the learner.
  }
}

// ---- Dexie store --------------------------------------------------------------------------------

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

const databases = new WeakMap<ProgressStore, TnkDb>();

/**
 * The Dexie database behind a store, or undefined for the memory store. Only the lazy export module
 * needs it (dexie-export-import works on a Dexie instance).
 */
export function dexieDbOf(store: ProgressStore): TnkDb | undefined {
  return databases.get(store);
}

export function dexieStore(db: TnkDb): ProgressStore {
  const raw: Tables = {
    settings: wrap(db.settings),
    lessonProgress: wrap(db.lessonProgress),
    cards: wrap(db.cards),
    reviewLogs: wrap(db.reviewLogs),
    attempts: wrap(db.attempts),
    studyDays: wrap(db.studyDays),
    notes: wrap(db.notes),
    feedback: wrap(db.feedback),
  };
  const store: ProgressStore = {
    ...withPersistOnFirstWrite(raw, (fn) => Dexie.ignoreTransaction(fn)),
    status: "ready",
    transaction: (fn) => db.transaction("rw", db.tables, () => fn(store)),
  };
  // Another tab upgrading the schema (versionchange, here) or this tab being held up by an old one
  // (blocked) both mean the learner has to reload; Dexie closes the connection itself on versionchange.
  db.on("blocked", () => setStatus(store, "blocked"));
  db.on("versionchange", () => setStatus(store, "blocked"));
  databases.set(store, db);
  return store;
}

// ---- memory store -------------------------------------------------------------------------------

/** Primary key of each table; tables not listed use an auto-incrementing `id`. */
const KEY_PATH: Partial<Record<keyof TableRows, string>> = {
  settings: "key",
  lessonProgress: "lessonId",
  cards: "cardId",
  studyDays: "day",
};

function memoryTable<Row, Key>(keyPath: string | undefined): ProgressTable<Row, Key> {
  const rows = new Map<unknown, Row>();
  let nextId = 1;
  const keyOf = (row: Row): Key => {
    const record = row as Record<string, unknown>;
    if (keyPath !== undefined) return record[keyPath] as Key;
    const given = record.id;
    if (typeof given === "number") {
      nextId = Math.max(nextId, given + 1);
      return given as Key;
    }
    const key = nextId++;
    record.id = key;
    return key as Key;
  };
  const store = (row: Row): Key => {
    const copy = structuredClone(row);
    const key = keyOf(copy);
    rows.set(key, copy);
    return key;
  };
  return {
    get: async (key) => {
      const row = rows.get(key);
      return row === undefined ? undefined : structuredClone(row);
    },
    put: async (row) => store(row),
    add: async (row) => {
      const key = (row as Record<string, unknown>)[keyPath ?? "id"];
      if (key !== undefined && rows.has(key)) throw new Error(`Key already exists: ${String(key)}`);
      return store(row);
    },
    bulkPut: async (list) => {
      for (const row of list) store(row);
    },
    delete: async (key) => {
      rows.delete(key);
    },
    toArray: async () => [...rows.values()].map((row) => structuredClone(row)),
    count: async () => rows.size,
    clear: async () => {
      rows.clear();
    },
  };
}

export function memoryStore(): ProgressStore {
  const raw = Object.fromEntries(
    TABLES.map((name) => [name, memoryTable(KEY_PATH[name])]),
  ) as Tables;
  const store: ProgressStore = {
    ...withPersistOnFirstWrite(raw, (fn) => fn()),
    status: "unavailable",
    // One thread and no await gaps between tables: nothing else can interleave a memory store.
    transaction: (fn) => fn(store),
  };
  return store;
}

// ---- open ---------------------------------------------------------------------------------------

export interface OpenOptions {
  /** Passed to Dexie; tests pass `{ indexedDB, IDBKeyRange }` from fake-indexeddb. */
  dexie?: DexieOptions;
}

/**
 * Open the database. A browser with no IndexedDB, or one that fails to open it, gets the memory
 * store with status "unavailable": the lesson still runs and progress lasts until the window closes.
 */
export async function openProgressStore(options: OpenOptions = {}): Promise<ProgressStore> {
  try {
    const db = new TnkDb(options.dexie);
    await db.open();
    return dexieStore(db);
  } catch {
    return memoryStore();
  }
}

let cached: Promise<ProgressStore> | undefined;

/** The one store for this page session. */
export function getProgressStore(): Promise<ProgressStore> {
  cached ??= openProgressStore();
  return cached;
}

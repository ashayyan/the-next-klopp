// Test helper, never imported by app code (src/progress/lazy-imports.test.ts fails if it is): a Dexie
// store on fake-indexeddb, a fresh database per call, so tests never share rows.
import type { DexieOptions } from "dexie";
import { IDBFactory, IDBKeyRange } from "fake-indexeddb";
import { openProgressStore, type ProgressStore } from "./store.ts";

/** Dexie options for a new, empty IndexedDB world. */
export function freshIndexedDb(): DexieOptions {
  return { indexedDB: new IDBFactory(), IDBKeyRange };
}

/** A ready, Dexie-backed store on its own fake IndexedDB. */
export function testStore(): Promise<ProgressStore> {
  return openProgressStore({ dexie: freshIndexedDb() });
}

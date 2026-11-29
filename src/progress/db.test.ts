// @vitest-environment node
// The tnk database and the store's degraded states, on fake-indexeddb (a fresh database per test).
import Dexie from "dexie";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DB_NAME, DB_VERSION, TABLE_NAMES, TABLE_SCHEMA, TnkDb } from "./db.ts";
import { onStoreStatus, openProgressStore } from "./store.ts";
import { freshIndexedDb, testStore } from "./testing.ts";

afterEach(() => {
  vi.unstubAllGlobals();
});

const ROW = {
  lessonId: "fx-pitch-tools",
  lessonVersion: 1,
  stepId: "see-the-pitch",
  stage: "see" as const,
  doneStepIds: [],
  startedAt: "2026-12-01T09:30:00.000Z",
  updatedAt: "2026-12-01T09:30:00.000Z",
};

describe("TnkDb", () => {
  it("opens database tnk at version 1 with the eight tables and the exact index strings", async () => {
    const options = freshIndexedDb();
    const db = new TnkDb(options);
    await db.open();
    expect(db.name).toBe("tnk");
    expect(DB_NAME).toBe("tnk");
    expect(DB_VERSION).toBe(1);
    expect(db.verno).toBe(1);
    expect(db.tables.map((t) => t.name).sort()).toEqual([...TABLE_NAMES].sort());
    expect(TABLE_NAMES).toHaveLength(8);
    expect(TABLE_SCHEMA).toEqual({
      settings: "key",
      lessonProgress: "lessonId",
      cards: "cardId, dueDay, lessonId",
      reviewLogs: "++id, cardId, reviewedAt",
      attempts: "++id, lessonId, kind, at, *skills",
      studyDays: "day",
      notes: "++id, lessonId",
      feedback: "++id, createdAt",
    });
    const attempts = db.table("attempts").schema;
    expect(attempts.primKey.keyPath).toBe("id");
    expect(attempts.primKey.auto).toBe(true);
    expect(attempts.indexes.map((i) => i.name).sort()).toEqual([
      "at",
      "kind",
      "lessonId",
      "skills",
    ]);
    expect(attempts.indexes.find((i) => i.name === "skills")?.multi).toBe(true);
    db.close();
  });

  // Upgrade scaffold: one case per released version. A future version(2) adds a case that writes
  // through the previous version's definition and reads the row back through TnkDb.
  it("reads back a row written through a version(1) database of the same name", async () => {
    const options = freshIndexedDb();
    const old = new Dexie("tnk", options);
    old.version(1).stores(TABLE_SCHEMA);
    await old.table("lessonProgress").put(ROW);
    old.close();

    const db = new TnkDb(options);
    await db.open();
    expect(await db.lessonProgress.get("fx-pitch-tools")).toEqual(ROW);
    db.close();
  });
});

describe("the progress store", () => {
  it("is ready on IndexedDB and round-trips a row", async () => {
    const store = await testStore();
    expect(store.status).toBe("ready");
    await store.lessonProgress.put(ROW);
    expect(await store.lessonProgress.get("fx-pitch-tools")).toEqual(ROW);
    expect(await store.lessonProgress.count()).toBe(1);
    const id = await store.attempts.add({
      kind: "quiz",
      lessonId: "fx-pitch-tools",
      skills: ["a"],
      correct: true,
      ms: 10,
      at: ROW.startedAt,
    });
    expect(id).toBe(1);
  });

  it("runs a multi-table transaction", async () => {
    const store = await testStore();
    await store.transaction(async (tx) => {
      await tx.lessonProgress.put(ROW);
      await tx.studyDays.put({ day: "2026-12-01", units: 1, minutes: 5, lowEnergy: false });
    });
    expect(await store.studyDays.count()).toBe(1);
  });

  it("falls back to memory with status unavailable when IndexedDB is missing", async () => {
    expect(globalThis.indexedDB).toBeUndefined();
    const store = await openProgressStore();
    expect(store.status).toBe("unavailable");
    await store.lessonProgress.put(ROW);
    expect(await store.lessonProgress.get("fx-pitch-tools")).toEqual(ROW);
    // Auto-increment tables count up like IndexedDB does.
    const a = await store.notes.add({ createdAt: ROW.startedAt, text: "one" });
    const b = await store.notes.add({ createdAt: ROW.startedAt, text: "two" });
    expect([a, b]).toEqual([1, 2]);
    expect((await store.notes.toArray()).map((n) => n.text)).toEqual(["one", "two"]);
    await store.notes.delete(1);
    expect(await store.notes.count()).toBe(1);
    await store.notes.clear();
    expect(await store.notes.count()).toBe(0);
  });

  it("falls back to memory when the database fails to open", async () => {
    const options = freshIndexedDb();
    const failing = {
      ...options,
      indexedDB: {
        open: () => {
          throw new Error("denied");
        },
      },
    };
    const store = await openProgressStore({ dexie: failing as never });
    expect(store.status).toBe("unavailable");
    await store.settings.put({ key: "focus", value: true });
    expect((await store.settings.get("focus"))?.value).toBe(true);
  });

  it("sets status blocked when another tab upgrades the database", async () => {
    const options = freshIndexedDb();
    const store = await openProgressStore({ dexie: options });
    expect(store.status).toBe("ready");
    const seen: string[] = [];
    const off = onStoreStatus((s) => seen.push(s));

    const newer = new Dexie("tnk", options);
    newer.version(2).stores(TABLE_SCHEMA);
    await newer.open();

    expect(store.status).toBe("blocked");
    expect(seen).toContain("blocked");
    off();
    newer.close();
  });

  it("asks the browser for persistent storage once, on the first successful write", async () => {
    const persist = vi.fn(async () => true);
    vi.stubGlobal("navigator", { storage: { persist } });
    const store = await testStore();
    expect(persist).not.toHaveBeenCalled();
    await store.lessonProgress.put(ROW);
    await store.studyDays.put({ day: "2026-12-01", units: 1, minutes: 5, lowEnergy: false });
    await vi.waitFor(async () => {
      expect((await store.settings.get("persist"))?.value).toBe("granted");
    });
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("records a refusal and survives a browser without the storage API", async () => {
    vi.stubGlobal("navigator", { storage: { persist: async () => false } });
    const refused = await testStore();
    await refused.lessonProgress.put(ROW);
    await vi.waitFor(async () => {
      expect((await refused.settings.get("persist"))?.value).toBe("refused");
    });

    vi.stubGlobal("navigator", {});
    const none = await testStore();
    await none.lessonProgress.put(ROW);
    expect(await none.settings.get("persist")).toBeUndefined();
  });
});

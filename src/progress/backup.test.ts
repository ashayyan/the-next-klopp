// PH-05: an import into a browser that holds no progress needs no confirmation. Settings alone (the
// persist answer, the last export) are not progress; any learner row is; an unreadable store counts
// as holding progress so the confirmation is never skipped by mistake.
import { describe, expect, it } from "vitest";
import { hasStoredProgress } from "./backup.ts";
import type { ProgressStore } from "./store.ts";
import { testStore } from "./testing.ts";

describe("hasStoredProgress", () => {
  it("is false for an empty store and for settings alone", async () => {
    const store = await testStore();
    expect(await hasStoredProgress(store)).toBe(false);
    await store.settings.put({ key: "persist", value: "granted" });
    expect(await hasStoredProgress(store)).toBe(false);
  });

  it("is true once a study day is stored", async () => {
    const store = await testStore();
    await store.studyDays.put({ day: "2026-12-01", units: 1, minutes: 5, lowEnergy: false });
    expect(await hasStoredProgress(store)).toBe(true);
  });

  it("is true when the store cannot be read", async () => {
    // Every table answers count() with a rejection, as a blocked database does.
    const broken = new Proxy(
      {},
      { get: () => ({ count: () => Promise.reject(new Error("blocked")) }) },
    ) as unknown as ProgressStore;
    expect(await hasStoredProgress(broken)).toBe(true);
  });
});

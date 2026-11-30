// @vitest-environment node
// The goals settings row (T0-03, D-28, D-29): a read never throws and falls back to the empty value,
// a write validates first and refuses what the schema refuses.
import { describe, expect, it } from "vitest";
import { EMPTY_GOALS, readGoals, writeGoals } from "./goals.ts";
import type { GoalsValue } from "./schema.ts";
import { testStore } from "./testing.ts";

const goals: GoalsValue = {
  version: 1,
  primaryRole: "sporting-director",
  secondRole: "head-of-recruitment",
  why: "I want to build a squad with a plan.",
  plan: { when: "after dinner", action: "open-short-session" },
};

describe("readGoals", () => {
  it("gives the empty value when there is no row", async () => {
    const store = await testStore();
    expect(await readGoals(store)).toEqual({ version: 1 });
    expect(EMPTY_GOALS).toEqual({ version: 1 });
  });

  it("gives the empty value when the stored row fails the goals schema", async () => {
    const store = await testStore();
    const broken = { key: "goals", value: { version: 1, why: "x".repeat(281) } };
    await store.settings.put(broken as never);
    expect(await readGoals(store)).toEqual({ version: 1 });
    const equal = { key: "goals", value: { ...goals, secondRole: goals.primaryRole } };
    await store.settings.put(equal as never);
    expect(await readGoals(store)).toEqual({ version: 1 });
  });

  it("never throws when the store fails", async () => {
    const store = await testStore();
    store.settings.get = () => Promise.reject(new Error("closed"));
    expect(await readGoals(store)).toEqual({ version: 1 });
  });

  it("gives a fresh empty value each time, so a caller cannot change the next read", async () => {
    const store = await testStore();
    const first = await readGoals(store);
    first.why = "changed";
    expect(await readGoals(store)).toEqual({ version: 1 });
  });
});

describe("writeGoals", () => {
  it("stores a valid value and reads it back unchanged", async () => {
    const store = await testStore();
    expect(await writeGoals(goals, store)).toBe(true);
    expect(await readGoals(store)).toEqual(goals);
    expect(await store.settings.get("goals")).toEqual({ key: "goals", value: goals });
  });

  it("stores the empty value", async () => {
    const store = await testStore();
    expect(await writeGoals({ version: 1 }, store)).toBe(true);
    expect(await readGoals(store)).toEqual({ version: 1 });
  });

  it("stores a plan that has a when text and no action yet (CR-A-01)", async () => {
    const store = await testStore();
    const value = { version: 1 as const, plan: { when: "after dinner" } };
    expect(await writeGoals(value, store)).toBe(true);
    expect(await readGoals(store)).toEqual(value);
  });

  it("refuses equal roles, a why of 281 characters, a when of 61 characters and an unknown action, and writes nothing", async () => {
    const store = await testStore();
    const bad = [
      { ...goals, secondRole: goals.primaryRole },
      { ...goals, why: "x".repeat(281) },
      { ...goals, plan: { when: "x".repeat(61), action: "do-reviews" } },
      { ...goals, plan: { when: "evening", action: "read" } },
    ];
    for (const value of bad) {
      expect(await writeGoals(value as never, store)).toBe(false);
    }
    expect(await store.settings.count()).toBe(0);
  });

  it("returns false when the write fails", async () => {
    const store = await testStore();
    store.settings.put = () => Promise.reject(new Error("closed"));
    expect(await writeGoals(goals, store)).toBe(false);
  });

  it("keeps a good row when a later write is refused", async () => {
    const store = await testStore();
    await writeGoals(goals, store);
    expect(await writeGoals({ ...goals, why: "x".repeat(281) }, store)).toBe(false);
    expect(await readGoals(store)).toEqual(goals);
  });
});
